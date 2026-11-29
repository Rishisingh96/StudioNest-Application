import express from "express"
import Album from "../models/Album";
import { calculateAlbum } from "../utils/calculateAlbum";

const router = express.Router();

router.post("/calculate", async(req,res) =>{
    try{
        const {albumId, totalImages} = req.body;

        const album = await Album.findById(albumId);

        if(!album){
            return res.status(404).json({message:"Album not found"});
        }
        const result = calculateAlbum({
            totalImages, 
            imagesPreSheet:album.imagesPerSheet, 
            pricePerSheet: album.pricePerSheet
        });

        res.json({
            totalImages,
            imagesPerSheet:album.imagesPerSheet,
            pricePerSheet: album.pricePerSheet,
            sheets: result.sheets,
            totalPrice: result.totalPrice
        });
    }catch(error){
        res.status(500).json({message: error.message});
    }
});

export default router;