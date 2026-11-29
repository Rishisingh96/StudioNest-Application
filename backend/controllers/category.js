app.get("/api/categories", async (req, res) => {
  const data = await Category.find();
  res.json(data);
});