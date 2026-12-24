const mongoose = require("mongoose")
const { PDFParse } = require("pdf-parse")
const { generateResumePdf, hasAiApiKey, getReportModel } = require("../services/ai.service")
const { generateInterviewReportWithFallback } = require("../services/reportGeneration.service")
const interviewReportModel = require("../models/interviewReport.model")




function classifyGenerationError(error, stage) {
    const providerStatus = error?.status || error?.statusCode
    const msg = String(error?.message || "").toLowerCase()

    if (error?.code === "MISSING_API_KEY") {
        return {
            httpStatus: 500,
            errorCode: "MISSING_API_KEY",
            message: "AI API key is not configured on the server."
        }
    }

    if (stage === "db_save") {
        return {
            httpStatus: error?.name === "ValidationError" ? 400 : 500,
            errorCode: "DB_SAVE_FAILED",
            message: "Failed to save the generated interview plan to the database."
        }
    }

    if (
        error?.name === "AbortError" ||
        error?.name === "TimeoutError" ||
        error?.code === "ETIMEDOUT" ||
        providerStatus === 408 ||
        providerStatus === 504
    ) {
        return {
            httpStatus: 504,
            errorCode: "AI_TIMEOUT",
            message: "AI request timed out. Please try again."
        }
    }

    if (
        error?.code === "EMPTY_AI_RESPONSE" ||
        error?.code === "INVALID_AI_JSON" ||
        error?.name === "ZodError"
    ) {
        return {
            httpStatus: 502,
            errorCode: error?.code || "INVALID_AI_SCHEMA",
            message: "AI returned an empty or invalid structured response."
        }
    }

    if (
        providerStatus === 429 ||
        msg.includes("resource_exhausted") ||
        msg.includes("quota") ||
        msg.includes("rate limit")
    ) {
        return {
            httpStatus: 429,
            errorCode: "QUOTA_EXCEEDED",
            message: "AI quota or rate limit exceeded. Please try again shortly."
        }
    }

    if (
        providerStatus === 401 ||
        providerStatus === 403 ||
        msg.includes("api key not valid") ||
        msg.includes("api_key_invalid") ||
        msg.includes("permission_denied") ||
        msg.includes("permission denied")
    ) {
        return {
            httpStatus: 502,
            errorCode: "INVALID_API_KEY",
            message: "AI API key is invalid or restricted."
        }
    }

    if (
        providerStatus === 404 ||
        (msg.includes("model") && (msg.includes("not found") || msg.includes("not supported") || msg.includes("deprecated")))
    ) {
        return {
            httpStatus: 502,
            errorCode: "MODEL_UNAVAILABLE",
            message: "Configured AI model is unavailable or unsupported."
        }
    }

    if (
        providerStatus === 400 ||
        msg.includes("invalid_argument") ||
        msg.includes("schema")
    ) {
        return {
            httpStatus: 400,
            errorCode: "INVALID_REQUEST_SCHEMA",
            message: "AI request schema was rejected by the provider."
        }
    }

    return {
        httpStatus: 500,
        errorCode: error?.code || "GENERATION_FAILED",
        message: "Failed to generate interview report."
    }
}

/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */
async function generateInterViewReportController(req, res) {
    const startedAt = Date.now()
    let stage = "input_validation"
    const { selfDescription = "", jobDescription = "" } = req.body || {}
    const safeSelfDesc = typeof selfDescription === "string" ? selfDescription : ""
    const safeJobDesc = typeof jobDescription === "string" ? jobDescription : ""
    let resumeText = ""

    try {
        if (req.file?.buffer) {
            stage = "pdf_parse"
            let parser
            try {
                const pdfBuffer = Buffer.isBuffer(req.file.buffer) ? req.file.buffer : Buffer.from(req.file.buffer)
                parser = new PDFParse({ data: Uint8Array.from(pdfBuffer) })
                const parsedPdf = await parser.getText()
                resumeText = parsedPdf?.text || ""
            } catch (error) {
                console.error("Interview report generation failed:", {
                    stage,
                    durationMs: Date.now() - startedAt,
                    hasPdf: true,
                    pdfSizeBytes: req.file.size || req.file.buffer.length,
                    errorName: error?.name,
                    errorMessage: error?.message
                })
                return res.status(400).json({
                    message: "Failed to parse the uploaded resume PDF.",
                    error: error.message,
                    stage
                })
            } finally {
                if (parser) {
                    await parser.destroy().catch(() => {})
                }
            }
        }

        stage = "input_validation"
        if (!safeJobDesc.trim()) {
            return res.status(400).json({
                message: "Job description is required.",
                stage
            })
        }

        if (!resumeText.trim() && !safeSelfDesc.trim()) {
            return res.status(400).json({
                message: "Either a resume or a self description is required.",
                stage
            })
        }

        stage = "ai_generate"
        const interViewReportByAi = await generateInterviewReportWithFallback({
            resume: resumeText,
            selfDescription: safeSelfDesc,
            jobDescription: safeJobDesc
        })

        stage = "db_save"
        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeText,
            selfDescription: safeSelfDesc,
            jobDescription: safeJobDesc,
            ...interViewReportByAi
        })

        res.status(201).json({
            message: "Interview report generated successfully.",
            interviewReport
        })
    } catch (error) {
        const providerStatus = error?.status || error?.statusCode
        const classified = classifyGenerationError(error, stage)

        console.error("Interview report generation failed:", {
            stage,
            durationMs: Date.now() - startedAt,
            httpStatus: classified.httpStatus,
            providerStatus,
            errorCode: classified.errorCode,
            errorName: error?.name,
            errorMessage: error?.message,
            model: getReportModel(),
            hasApiKey: hasAiApiKey(),
            hasPdf: Boolean(req.file?.buffer),
            pdfSizeBytes: req.file?.size || 0,
            resumeTextLength: resumeText.length,
            selfDescriptionLength: safeSelfDesc.length,
            jobDescriptionLength: safeJobDesc.length,
            dbReadyState: mongoose.connection.readyState
        })

        res.status(classified.httpStatus).json({
            message: classified.message,
            errorCode: classified.errorCode,
            stage
        })
    }

}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {
    const { interviewId } = req.params

    if (!mongoose.Types.ObjectId.isValid(interviewId)) {
        return res.status(400).json({
            message: "Invalid interview report ID."
        })
    }

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}


/** 
 * @description Controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan")

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    })
}


/**
 * @description Controller to generate resume PDF based on user self description, resume and job description.
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params

    if (!mongoose.Types.ObjectId.isValid(interviewReportId)) {
        return res.status(400).json({
            message: "Invalid interview report ID."
        })
    }

    const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    const { resume, jobDescription, selfDescription } = interviewReport

    try {
        const pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription })

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
        })

        return res.send(pdfBuffer)
    } catch (error) {
        console.error("Resume PDF controller failed:", error)
        return res.status(500).json({
            message: "Failed to generate resume PDF.",
            error: error.message
        })
    }
}

module.exports = { generateInterViewReportController, getInterviewReportByIdController, getAllInterviewReportsController, generateResumePdfController }