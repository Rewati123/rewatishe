import Link from 'next/link';
import ProductGrid from './ProductGrid';

export default function CategorySection({ categoryName, products }) {
  if (!products || products.length === 0) return null;

  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{categoryName}</h2>
        <Link href={`/category/${categoryName.toLowerCase().replace(/\s+/g, '-')}`} 
              className="text-brand hover:text-brand-600 font-medium">
          View All
        </Link>
      </div>
      <ProductGrid products={products} columns="grid-cols-2 md:grid-cols-3" />
    </section>
  );
}