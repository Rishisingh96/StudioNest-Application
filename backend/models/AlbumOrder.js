const mongoose = require('mongoose');

const albumOrderSchema = new mongoose.Schema({
    albumId:{
        type: mongoose.Schema.Types.ObjectId,
        ref:"Album"
    },

    images:[String], 
    totalImages:Number,
    sheets:Number,
    pricePerSheet:Number,
    totalPrice:Number
}, {timestamps:true});

module.exports = mongoose.model('AlbumOrder', albumOrderSchema);
