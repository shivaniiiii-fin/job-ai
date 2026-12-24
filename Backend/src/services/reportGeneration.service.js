const aiService = require("./ai.service")
const { generateLocalFeedback } = require("./localFeedback.service")

const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile"
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

const OVERALL_DEADLINE_MS = 45000
const GEMINI_ATTEMPT_TIMEOUT_MS = 20000
const GEMINI_RETRY_DELAY_MS = 800
const GEMINI_MAX_ATTEMPTS = 2 // 1 initial attempt + 1 retry on transient errors only
const GROQ_TIMEOUT_MS = 20000
const MIN_REMAINING_MS_FOR_CALL = 3000

function getGroqApiKey() {
    return process.env.GROQ_API_KEY || ""
}

function getGroqModel() {
    return process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

function withTimeout(promise, ms, label) {
    let timer
    const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
            const err = new Error(`${label} exceeded timeout of ${ms}ms.`)
            err.name = "TimeoutError"
            err.code = "DEADLINE_EXCEEDED"
            reject(err)
        }, ms)
        if (timer.unref) timer.unref()
    })
    return Promise.race([ promise, timeoutPromise ]).finally(() => clearTimeout(timer))
}

function isRetryableGeminiError(error) {
    const status = error?.status || error?.statusCode
    const code = String(error?.code || "").toUpperCase()
    const name = String(error?.name || "")
    const msg = String(error?.message || "").toLowerCase()

    // Never retry permanent config, auth, invalid model, bad schema, or rate limit errors
    if (
        code === "MISSING_API_KEY" ||
        status === 400 ||
        status === 401 ||
        status === 403 ||
        status === 404 ||
        status === 429 ||
        msg.includes("resource_exhausted") ||
        msg.includes("quota") ||
        msg.includes("rate limit") ||
        msg.includes("api key not valid") ||
        msg.includes("api_key_invalid")
    ) {
        return false
    }

    if (status === 500 || status === 502 || status === 503 || status === 504 || status === 408) {
        return true
    }

    if (
        name === "AbortError" ||
        name === "TimeoutError" ||
        code === "ETIMEDOUT" ||
        code === "ECONNRESET" ||
        code === "ECONNREFUSED" ||
        code === "ENOTFOUND" ||
        msg.includes("unavailable") ||
        msg.includes("high demand") ||
        msg.includes("timeout") ||
        msg.includes("timed out") ||
        msg.includes("fetch failed")
    ) {
        return true
    }

    return false
}

function extractJsonContent(rawText) {
    const trimmed = String(rawText || "").trim()
    if (!trimmed) {
        const err = new Error("Empty response received from Groq.")
        err.code = "EMPTY_AI_RESPONSE"
        throw err
    }
    try {
        return JSON.parse(trimmed)
    } catch (parseErr) {
        const err = new Error(`Invalid JSON received from Groq: ${parseErr.message}`)
        err.code = "INVALID_AI_JSON"
        throw err
    }
}

async function callGroqForReport({ resume, selfDescription, jobDescription, timeoutMs = GROQ_TIMEOUT_MS, fetchImpl = fetch }) {
    const apiKey = getGroqApiKey()
    if (!apiKey) {
        const err = new Error("GROQ_API_KEY is not configured.")
        err.code = "MISSING_GROQ_API_KEY"
        throw err
    }

    const model = getGroqModel()
    const basePrompt = aiService.buildInterviewReportPrompt({ resume, selfDescription, jobDescription })
    const schemaInstruction = `Respond with ONLY a valid JSON object matching this exact schema (no markdown fences, no commentary):
{
  "title": "string (job title)",
  "matchScore": number (0 to 100),
  "technicalQuestions": [{ "question": "string", "intention": "string", "answer": "string" }],
  "behavioralQuestions": [{ "question": "string", "intention": "string", "answer": "string" }],
  "skillGaps": [{ "skill": "string", "severity": "low" | "medium" | "high" }],
  "preparationPlan": [{ "day": number, "focus": "string", "tasks": ["string"] }]
}`

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
        const response = await fetchImpl(GROQ_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model,
                messages: [
                    {
                        role: "system",
                        content: "You are a senior technical interviewer and career coach. Return strictly valid JSON only."
                    },
                    {
                        role: "user",
                        content: `${basePrompt}\n${schemaInstruction}`
                    }
                ],
                response_format: { type: "json_object" }
            }),
            signal: controller.signal
        })

        if (!response.ok) {
            let errorMessage = `Groq request failed with HTTP ${response.status}`
            try {
                const body = await response.json()
                if (body?.error?.message) {
                    errorMessage = body.error.message
                }
            } catch {
                // Keep generic HTTP error message if body isn't JSON
            }
            const err = new Error(errorMessage)
            err.status = response.status
            err.code = "GROQ_HTTP_ERROR"
            throw err
        }

        const data = await response.json()
        const rawContent = data?.choices?.[0]?.message?.content
        const parsed = extractJsonContent(rawContent)
        return aiService.interviewReportSchema.parse(parsed)
    } finally {
        clearTimeout(timer)
    }
}

function logAttemptFailure(details) {
    console.warn("AI provider attempt failed:", details)
}

/**
 * Centralized 3-level fallback orchestrator:
 *   Gemini -> Groq (optional) -> Local rule-based report
 * Uses bounded retries, per-attempt timeouts, and an overall deadline.
 */
async function generateInterviewReportWithFallback(input, options = {}) {
    const {
        overallDeadlineMs = OVERALL_DEADLINE_MS,
        geminiAttemptTimeoutMs = GEMINI_ATTEMPT_TIMEOUT_MS,
        geminiRetryDelayMs = GEMINI_RETRY_DELAY_MS,
        groqTimeoutMs = GROQ_TIMEOUT_MS,
        minRemainingMsForCall = MIN_REMAINING_MS_FOR_CALL,
        generateWithGemini = aiService.generateInterviewReport,
        generateWithGroq = callGroqForReport,
        generateLocal = generateLocalFeedback
    } = options

    const deadlineAt = Date.now() + overallDeadlineMs
    const remainingMs = () => deadlineAt - Date.now()

    // Level 1: Gemini (existing configured model only)
    for (let attempt = 1; attempt <= GEMINI_MAX_ATTEMPTS; attempt++) {
        const budget = remainingMs()
        if (budget < minRemainingMsForCall) {
            break
        }

        const attemptTimeout = Math.min(geminiAttemptTimeoutMs, budget)
        const attemptStarted = Date.now()
        try {
            const report = await withTimeout(
                generateWithGemini({
                    ...input,
                    timeoutMs: attemptTimeout
                }),
                attemptTimeout,
                "Gemini request"
            )
            const validated = aiService.interviewReportSchema.parse(report)
            return {
                ...validated,
                provider: "gemini",
                isFallback: false,
                feedbackLabel: null,
                notice: null,
                fallbackSummary: null
            }
        } catch (err) {
            const retryable = isRetryableGeminiError(err)
            logAttemptFailure({
                provider: "gemini",
                model: aiService.getReportModel(),
                attempt,
                retryable,
                durationMs: Date.now() - attemptStarted,
                status: err?.status || err?.statusCode,
                errorCode: err?.code,
                errorName: err?.name,
                hasApiKey: aiService.hasAiApiKey()
            })

            if (!retryable || attempt >= GEMINI_MAX_ATTEMPTS) {
                break
            }
            if (remainingMs() <= geminiRetryDelayMs + minRemainingMsForCall) {
                break
            }
            await sleep(geminiRetryDelayMs)
        }
    }

    // Level 2: Groq (optional — skip cleanly if GROQ_API_KEY is not configured)
    const hasGroqKey = Boolean(getGroqApiKey())
    if (hasGroqKey && remainingMs() >= minRemainingMsForCall) {
        const groqBudget = Math.min(groqTimeoutMs, remainingMs())
        const groqStarted = Date.now()
        try {
            const report = await withTimeout(
                generateWithGroq({
                    ...input,
                    timeoutMs: groqBudget
                }),
                groqBudget,
                "Groq request"
            )
            const validated = aiService.interviewReportSchema.parse(report)
            return {
                ...validated,
                provider: "groq",
                isFallback: false,
                feedbackLabel: null,
                notice: null,
                fallbackSummary: null
            }
        } catch (err) {
            logAttemptFailure({
                provider: "groq",
                model: getGroqModel(),
                attempt: 1,
                durationMs: Date.now() - groqStarted,
                status: err?.status || err?.statusCode,
                errorCode: err?.code,
                errorName: err?.name,
                hasApiKey: true
            })
        }
    } else if (!hasGroqKey) {
        console.info("AI fallback: GROQ_API_KEY not configured, skipping Groq provider.")
    }

    // Level 3: Deterministic local rule-based fallback
    console.info("AI fallback: activating local rule-based Basic Interview Feedback generator.")
    return generateLocal(input)
}

module.exports = {
    DEFAULT_GROQ_MODEL,
    isRetryableGeminiError,
    callGroqForReport,
    generateInterviewReportWithFallback
}
