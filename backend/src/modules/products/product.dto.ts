export interface CreateProductDTO {
  name: string;
  description: string;
  price: number | string;
  category: string;
  stock: number | string;
  imageUrl?: string;
}

export interface UpdateProductDTO {
  name?: string;
  description?: string;
  price?: number | string;
  category?: string;
  stock?: number | string;
  imageUrl?: string;
}
