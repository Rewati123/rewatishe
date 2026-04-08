import ProductCard from './ProductCard';

export default function ProductGrid({ products, showDiscount = false, columns = "grid-cols-2 md:grid-cols-4" }) {
  return (
    <div className={`grid ${columns} gap-4`}>
      {products.map((product) => (
        <ProductCard key={`prod-${product.id}`} product={product} showDiscount={showDiscount} />
      ))}
    </div>
  );
}
