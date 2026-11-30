export const getCategories = async (): Promise<any[]> => {
  try {
    const res = await fetch('/api/categories');
    if (!res.ok) {
      return [];
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
};
