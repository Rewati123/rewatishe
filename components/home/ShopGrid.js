import ShopCard from './ShopCard';

export default function ShopGrid({ shops }) {
  return (
    <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
      {shops.map((shop) => (
        <ShopCard key={shop.id} shop={shop} />
      ))}
    </div>
  );
}