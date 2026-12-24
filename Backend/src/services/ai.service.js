const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const puppeteer = require("puppeteer")

const DEFAULT_MODEL = "gemini-3.5-flash-lite"
const AI_TIMEOUT_MS = 60000

let aiClient = null
let aiClientKey = null

function getApiKey() {
    return process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY || ""
}

function hasAiApiKey() {
    return Boolean(getApiKey())
}

function getReportModel() {
    return process.env.GEMINI_MODEL || DEFAULT_MODEL
}

function getResumeModel() {
    return process.env.GEMINI_RESUME_MODEL || process.env.GEMINI_MODEL || DEFAULT_MODEL
}

function getAiClient() {
    const apiKey = getApiKey()
    if (!apiKey) {
        const err = new Error("GOOGLE_GENAI_API_KEY (or GEMINI_API_KEY) is not configured on the server.")
        err.status = 500
        err.code = "MISSING_API_KEY"
        throw err
    }
    if (!aiClient || aiClientKey !== apiKey) {
        aiClient = new GoogleGenAI({ apiKey })
        aiClientKey = apiKey
    }
    return aiClient
}

function parseJsonResponse(response, schema, label) {
    const text = response?.text
    if (!text) {
        const finishReason = response?.candidates?.[0]?.finishReason
        const err = new Error(
            finishReason
                ? `Empty response received from AI while generating ${label} (finishReason: ${finishReason}).`
                : `Empty response received from AI while generating ${label}.`
        )
        err.code = "EMPTY_AI_RESPONSE"
        throw err
    }
    let parsed
    try {
        parsed = JSON.parse(text)
    } catch (parseErr) {
        const err = new Error(`Invalid JSON received from AI while generating ${label}: ${parseErr.message}`)
        err.code = "INVALID_AI_JSON"
        throw err
    }
    return schema.parse(parsed)
}

function toGeminiJsonSchema(schema) {
    return z.toJSONSchema(schema, { target: "openapi-3.0" })
}

const interviewReportSchema = z.object({
    matchScore: z.number().min(0).max(100).describe("A score between 0 and 100 indicating how well the candidate's profile matches the job description"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),

    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The behavioral question that can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    
    
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),

})

const resumePdfSchema = z.object({
    html: z.string().describe("The HTML content of the resume which can be converted to PDF using any library like puppeteer")
})

function buildInterviewReportPrompt({ resume, selfDescription, jobDescription }) {
    return `Generate an interview report for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}
`
}

async function generateInterviewReport({ resume, selfDescription, jobDescription, timeoutMs = AI_TIMEOUT_MS }) {
    const ai = getAiClient()
    const prompt = buildInterviewReportPrompt({ resume, selfDescription, jobDescription })

    const response = await ai.models.generateContent({
        model: getReportModel(),
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiJsonSchema(interviewReportSchema),
            httpOptions: { timeout: timeoutMs }
        }
    })

    return parseJsonResponse(response, interviewReportSchema, "interview report")
}



async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch({
        headless: true,
        args: [ "--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage" ]
    })
    try {
        const page = await browser.newPage();
        await page.setContent(htmlContent, { waitUntil: "networkidle0" })

        const pdfBuffer = await page.pdf({
            format: "A4", margin: {
                top: "20mm",
                bottom: "20mm",
                left: "15mm",
                right: "15mm"
            }
        })

        return Buffer.from(pdfBuffer)
    } finally {
        await browser.close()
    }
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
    const ai = getAiClient()

    const prompt = `Generate resume for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}

                        the response should be a JSON object with a single field "html" which contains the HTML content of the resume which can be converted to PDF using any library like puppeteer.
                        The resume should be tailored for the given job description and should highlight the candidate's strengths and relevant experience. The HTML content should be well-formatted and structured, making it easy to read and visually appealing.
                        The content of resume should be not sound like it's generated by AI and should be as close as possible to a real human-written resume.
                        you can highlight the content using some colors or different font styles but the overall design should be simple and professional.
                        The content should be ATS friendly, i.e. it should be easily parsable by ATS systems without losing important information.
                        The resume should not be so lengthy, it should ideally be 1-2 pages long when converted to PDF. Focus on quality rather than quantity and make sure to include all the relevant information that can increase the candidate's chances of getting an interview call for the given job description.
                    `

    const response = await ai.models.generateContent({
        model: getResumeModel(),
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiJsonSchema(resumePdfSchema),
            httpOptions: { timeout: AI_TIMEOUT_MS }
        }
    })


    const jsonContent = parseJsonResponse(response, resumePdfSchema, "resume HTML")

    const pdfBuffer = await generatePdfFromHtml(jsonContent.html)

    return pdfBuffer

}

module.exports = { generateInterviewReport, generateResumePdf, buildInterviewReportPrompt, hasAiApiKey, getReportModel, getResumeModel, interviewReportSchema, toGeminiJsonSchema }