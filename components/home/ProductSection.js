import SectionHeader from './SectionHeader';
import ProductGrid from './ProductGrid';

export default function ProductSection({ icon, title, iconColor, products, showDiscount = false, columns }) {
  if (!products || products.length === 0) return null;

  return (
    <section>
      <SectionHeader icon={icon} title={title} iconColor={iconColor} />
      <ProductGrid products={products} showDiscount={showDiscount} columns={columns} />
    </section>
  );
}