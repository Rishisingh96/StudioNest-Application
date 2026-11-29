const categorySchema = new mongoose.Schema({
  name: String,
  categoryId: String,
  parentCategoryId: String,
  level: Number
});

module.exports = mongoose.model("Category", categorySchema);