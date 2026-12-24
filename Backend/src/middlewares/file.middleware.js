const multer = require("multer")
const path = require("path")

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase()
        if (file.mimetype === "application/pdf" || ext === ".pdf") {
            cb(null, true)
        } else {
            cb(new Error("Only PDF files are supported for resume upload."))
        }
    }
})


module.exports = upload