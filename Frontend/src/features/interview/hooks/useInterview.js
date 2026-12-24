import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf } from "../services/interview.api"
import { useCallback, useContext, useEffect, useState } from "react"
import { InterviewContext } from "../interviewContext"
import { useParams } from "react-router"


export const useInterview = () => {

    const context = useContext(InterviewContext)
    const { interviewId } = useParams()
    const [ error, setError ] = useState("")
    const [ pdfLoading, setPdfLoading ] = useState(false)

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const { loading, setLoading, report, setReport, reports, setReports } = context

    const generateReport = useCallback(async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        setError("")
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            const reportData = response?.interviewReport ?? null
            setReport(reportData)
            return reportData
        } catch (err) {
            console.error(err)
            const msg = err?.response?.data?.message
            const detail = err?.response?.data?.error
            const stage = err?.response?.data?.stage
            const formatted = msg
                ? (detail && detail !== msg ? `${msg} (${stage ? `${stage}: ` : ""}${detail})` : msg)
                : (err?.code === "ECONNABORTED"
                    ? "Request timed out while generating the interview plan. Please try again."
                    : "Report generation failed. Please check your input or try again.")
            setError(formatted)
            return null
        } finally {
            setLoading(false)
        }
    }, [ setLoading, setReport ])

    const getReportById = useCallback(async (id) => {
        setLoading(true)
        setError("")
        try {
            const response = await getInterviewReportById(id)
            const reportData = response?.interviewReport ?? null
            setReport(reportData)
            if (!reportData) {
                setError("Interview report not found.")
            }
            return reportData
        } catch (err) {
            console.error(err)
            setReport(null)
            setError(err?.response?.data?.message || "Failed to load interview report.")
            return null
        } finally {
            setLoading(false)
        }
    }, [ setLoading, setReport ])

    const getReports = useCallback(async () => {
        setLoading(true)
        setError("")
        try {
            const response = await getAllInterviewReports()
            const list = response?.interviewReports ?? []
            setReports(list)
            return list
        } catch (err) {
            console.error(err)
            setReports([])
            return []
        } finally {
            setLoading(false)
        }
    }, [ setLoading, setReports ])

    const getResumePdf = useCallback(async (interviewReportId) => {
        setPdfLoading(true)
        setError("")
        let url = null
        let link = null
        try {
            const blobData = await generateResumePdf({ interviewReportId })
            url = window.URL.createObjectURL(new Blob([ blobData ], { type: "application/pdf" }))
            link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link)
            link.click()
        } catch (err) {
            console.error(err)
            setError("Failed to generate resume PDF. Please try again.")
        } finally {
            if (link && link.parentNode) {
                link.parentNode.removeChild(link)
            }
            if (url) {
                window.URL.revokeObjectURL(url)
            }
            setPdfLoading(false)
        }
    }, [])

    useEffect(() => {
        let active = true
        const loadInitialData = async () => {
            setLoading(true)
            setError("")
            if (interviewId) {
                try {
                    const response = await getInterviewReportById(interviewId)
                    if (!active) return
                    const reportData = response?.interviewReport ?? null
                    setReport(reportData)
                    if (!reportData) {
                        setError("Interview report not found.")
                    }
                } catch (err) {
                    if (!active) return
                    console.error(err)
                    setReport(null)
                    setError(err?.response?.data?.message || "Failed to load interview report.")
                } finally {
                    if (active) {
                        setLoading(false)
                    }
                }
            } else {
                try {
                    const response = await getAllInterviewReports()
                    if (!active) return
                    setReports(response?.interviewReports ?? [])
                } catch (err) {
                    if (!active) return
                    console.error(err)
                    setReports([])
                } finally {
                    if (active) {
                        setLoading(false)
                    }
                }
            }
        }
        loadInitialData()
        return () => {
            active = false
        }
    }, [ interviewId, setLoading, setReport, setReports ])

    return { loading, pdfLoading, error, report, reports, generateReport, getReportById, getReports, getResumePdf }

}