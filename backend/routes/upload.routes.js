import express from "express";
const router = express.Router();

router.post("/", upload.array("images", 1000), (req, res) =>{
    const files = req.files.map(file =>({
        url: `http://localhost:5000/uploads/${file.filename}`
    }));
    res.json({ images:files });
});

export default router;
