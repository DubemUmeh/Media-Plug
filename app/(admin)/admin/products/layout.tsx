/** Parallel modal slot: product edit opens in a dialog over the list
 *  (intercepting route under @modal), full page still serves direct visits. */
export default function ProductsLayout({ children, modal }: LayoutProps<"/admin/products">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
