const mongoose = require('mongoose');

const albumSchema = new mongoose.Schema({
    name:String, 
    type:String, 
    description:String,
    imagesPerSheet:Number,
    pricePerSheet:Number,
    isRecommended:{type:Boolean, default:false},
    sampleImages:[String],
},{timestamps:true});

module.exports = mongoose.model('Album', albumSchema);
