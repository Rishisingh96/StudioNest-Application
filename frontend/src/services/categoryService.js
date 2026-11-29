// services/categoryService.js

export const getCategories = async () => {
  try {
    const res = await fetch("/api/categories");
    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Error fetching categories:", error);
    return [];
  }
};