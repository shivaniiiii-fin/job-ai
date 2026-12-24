function countWords(text) {
    const cleaned = String(text || "").trim()
    if (!cleaned) return 0
    return cleaned.split(/\s+/).length
}

function extractTitle(jobDescription) {
    const firstLine = String(jobDescription || "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find(Boolean)
    if (!firstLine) return "Basic Interview Feedback"
    return firstLine.length > 72 ? `${firstLine.slice(0, 69)}...` : firstLine
}

function buildCompletenessObservations({ jobDescriptionWords, selfDescriptionWords, resumeWords, hasResume, hasSelfDescription }) {
    const observations = []

    if (jobDescriptionWords === 0) {
        observations.push("Job description was empty.")
    } else if (jobDescriptionWords < 30) {
        observations.push(`Job description is brief (${jobDescriptionWords} words); adding full requirements and responsibilities yields more specific preparation.`)
    } else {
        observations.push(`Job description provided (${jobDescriptionWords} words).`)
    }

    if (hasResume) {
        observations.push(
            resumeWords < 60
                ? `Resume PDF text extracted (${resumeWords} words). It appears very short — verify it is text-selectable rather than a scanned image.`
                : `Resume PDF text extracted (${resumeWords} words).`
        )
    } else {
        observations.push("No resume PDF was uploaded.")
    }

    if (hasSelfDescription) {
        observations.push(
            selfDescriptionWords < 20
                ? `Self-description provided (${selfDescriptionWords} words). Consider expanding it with role scope, tools used, and measurable outcomes.`
                : `Self-description provided (${selfDescriptionWords} words).`
        )
    } else {
        observations.push("No self-description was entered.")
    }

    return observations
}

/**
 * Deterministic local fallback report generator (no external API required).
 * Never fabricates technical correctness, match scores, strengths, or weaknesses.
 */
function generateLocalFeedback({ resume = "", selfDescription = "", jobDescription = "", qaItems = [] } = {}) {
    const safeResume = String(resume || "")
    const safeSelfDesc = String(selfDescription || "")
    const safeJobDesc = String(jobDescription || "")

    const jobDescriptionWords = countWords(safeJobDesc)
    const selfDescriptionWords = countWords(safeSelfDesc)
    const resumeWords = countWords(safeResume)
    const hasResume = resumeWords > 0
    const hasSelfDescription = selfDescriptionWords > 0

    const validQaItems = Array.isArray(qaItems) ? qaItems : []
    const totalQuestions = validQaItems.length
    const answeredQuestions = validQaItems.filter((item) => countWords(item?.answer) > 0).length
    const unansweredQuestions = Math.max(0, totalQuestions - answeredQuestions)

    const observations = buildCompletenessObservations({
        jobDescriptionWords,
        selfDescriptionWords,
        resumeWords,
        hasResume,
        hasSelfDescription
    })

    if (totalQuestions > 0) {
        observations.push(`Questions answered: ${answeredQuestions} of ${totalQuestions} (${unansweredQuestions} unanswered).`)
    }

    const title = extractTitle(safeJobDesc)

    return {
        title,
        matchScore: null,
        isFallback: true,
        provider: "local",
        feedbackLabel: "Basic Interview Feedback",
        notice: "Detailed AI evaluation is temporarily unavailable. Showing Basic Interview Feedback generated locally from your submitted inputs. No technical correctness judgment, personalized weaknesses, or match score has been fabricated.",
        fallbackSummary: {
            totalQuestions,
            answeredQuestions,
            unansweredQuestions,
            jobDescriptionWords,
            selfDescriptionWords,
            resumeWords,
            hasResume,
            hasSelfDescription,
            observations
        },
        technicalQuestions: [
            {
                question: "Walk through a recent project relevant to this role, explaining key architecture choices and trade-offs.",
                intention: "General preparation prompt (not an AI-evaluated score): helps structure technical storytelling.",
                answer: "Outline the problem, constraints, design decision, alternatives considered, and measurable result."
            },
            {
                question: "Which core requirement from the job description do you want to reinforce before the interview?",
                intention: "General preparation prompt: encourages targeted review of listed job requirements.",
                answer: "Pick 2-3 core skills from the job description and prepare one concrete example or walkthrough for each."
            }
        ],
        behavioralQuestions: [
            {
                question: "Describe a challenging situation or tight deadline and how you communicated progress and trade-offs.",
                intention: "General communication prompt: practices clear, concise structured answers.",
                answer: "Use the STAR structure — Situation, Task, Action (your specific contribution), and Result."
            },
            {
                question: "How do you prioritize tasks when requirements change mid-project?",
                intention: "General collaboration prompt: prepares concise decision-making examples.",
                answer: "Explain how you clarify impact, align with stakeholders, and communicate risks early."
            }
        ],
        skillGaps: [],
        preparationPlan: [
            {
                day: 1,
                focus: "Input Completeness & Role Mapping",
                tasks: [
                    ...observations.slice(0, 3),
                    "Highlight the top 5 responsibilities in the job description and match them to examples from your experience."
                ]
            },
            {
                day: 2,
                focus: "Structured Communication Practice",
                tasks: [
                    "Practice answering 3 project and behavioral prompts aloud using the STAR format.",
                    "Keep answers focused: summarize context in under 30 seconds, then explain your specific actions and outcomes."
                ]
            },
            {
                day: 3,
                focus: "Retry Full AI Review & Mock Walkthrough",
                tasks: [
                    "Re-run generation once AI providers recover to receive a full tailored report.",
                    "Prepare 3 thoughtful questions to ask the interviewer about team workflows, goals, and success metrics."
                ]
            }
        ]
    }
}

module.exports = { generateLocalFeedback }
