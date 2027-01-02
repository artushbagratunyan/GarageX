import Link from "next/link";

export default function Wordmark({ home = false }: { home?: boolean }) {
  return (
    <Link className="wordmark" href={home ? "#overview" : "/"} aria-label="GarageX home">
      Garage<span>X</span>
    </Link>
  );
}
