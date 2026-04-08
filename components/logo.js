import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center p-0 m-0">
  
      <img
        src="https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/sheconomy-logo/sheconomy-logo.png"
        alt="SHEconomy Logo"
        className="hidden md:block h-32 w-auto p-0 m-0"
      />
      {/* Mobile Logo */}
      <img
        src="https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/sheconomy-logo/80x80.png"
        alt="SHEconomy Logo"
        className="block md:hidden h-10 w-auto p-0 m-0"
      />
    </Link>
  );
}
