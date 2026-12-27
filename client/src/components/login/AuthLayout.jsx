export default function AuthLayout({ children }) {
  return (
    <div className="login">
      <section className="login-left">
        <div className="brand">
          <span className="logo">P</span>
          <div>
            <b>PROEZA</b>
            <small>Gestión de personas</small>
          </div>
        </div>
        <div className="login-copy">
          <div className="kicker">
            <i /> TALENTO HUMANO
          </div>
          <h1>La gestión de tu equipo, en un solo lugar.</h1>
          <p>
            Anticipa fechas importantes, organiza la información de tus
            colaboradores y mantén cada proceso bajo control.
          </p>
          {/* {FEATURES.map(([i, t, d]) => (
            <div className="feat" key={t}>
              <span>
                <i className={`bi bi-${i}`} />
              </span>
              <div>
                <b>{t}</b>
                <small>{d}</small>
              </div>
            </div>
          ))} */}
        </div>
        <div className="login-orb orb-one" />
        <div className="login-orb orb-two" />
      </section>
      <section className="login-right">{children}</section>
    </div>
  );
}
