import Link from "next/link";

export default function NotFound() {
  return (
    <div className="p-10 text-center">
      <h1 className="text-2xl font-bold">404</h1>
      <p>Page not found</p>
      <Link href="/" className="underline">Go Home</Link>
    </div>
  );
}
