export default function BrandMark({ dark = false }) {
  return (
    <div className={`brand-lockup ${dark ? 'brand-lockup-dark' : ''}`}>
      <div className="brand-wordmark">
        <strong>Gestão Gráfica</strong>
        <span>Pedidos e demonstrações</span>
      </div>
    </div>
  );
}
