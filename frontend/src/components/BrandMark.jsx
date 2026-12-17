export default function BrandMark({ dark = false, compact = false }) {
  return (
    <div className={`brand-lockup${dark ? ' brand-lockup--dark' : ''}${compact ? ' brand-lockup--compact' : ''}`}>
      <div className="brand-mark" aria-hidden="true">
        <span className="cmyk-logo" />
      </div>
      <div className={`brand-wordmark${compact ? ' lg:hidden' : ''}`}>
        <strong>Gestão Gráfica</strong>
        <span>Pedidos e demonstrações</span>
      </div>
    </div>
  );
}
