import "./globals.css";

export const metadata = {
  title: "Zenubit · Demos interactivas",
  description: "Prueba la gestión de un gimnasio, una barbería, una panadería, un restaurante de comida rápida, una tienda de ropa o una discoteca.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
