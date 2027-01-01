require("dotenv").config();
const cron = require("node-cron");
const { pool } = require("../config/db");
const nodemailer = require("nodemailer");

function differenceInDays(date1, date2) {
  const [year1, month1, day1] = date1.split("-").map(Number);
  const [year2, month2, day2] = date2.split("-").map(Number);

  const d1 = Date.UTC(year1, month1 - 1, day1);
  const d2 = Date.UTC(year2, month2 - 1, day2);

  return Math.abs(d1 - d2) / (1000 * 60 * 60 * 24);
}

function differenceWithoutYEarMeaning(date1) {
  const date2 = new Date();
  const [, month, day] = date1.split("-").map(Number);
  // const [, month2, day2] = date2.split("-").map(Number);
  let event = Date.UTC(date2.getFullYear(), month - 1, day);
  const today = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDay());
  if (event < today) {
    event = Date.UTC(date2.getFullYear() + 1, month - 1, day);
  }
  return Math.abs(event - today) / (1000 * 60 * 60 * 24);
}

const mailer = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});
async function sendReminders() {
  const TZ = "America/La_Paz";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD

  const [one_per_profile_event_rows] =
    await pool.query(`SELECT p.fecha_nacimiento,
        p.nombre_completo,
        p.vencimiento_ci,
        l.fecha_ingreso,
        l.fecha_conclusion_o_vencimiento_contrato AS vencimiento_contrato,
        l.jefe_inmediato AS correo_jefe_inmediato,
        l.correo_corporativo
    FROM datos_personales p
    INNER JOIN datos_laborales l ON p.id = l.id
    INNER JOIN datos_seguridad_social s ON s.id = l.id;`);

  // licencias (MANY PER PROFILE)
  const [licencias] = await pool.query(`
        SELECT p.id AS id_perfil, p.nombre_completo, 
	    	l.correo_corporativo, 
	    	lc.fecha_venc_licencia AS vencimiento_licencia,
	    	lc.tipo_licencia,
        lc.numero_licencia
    FROM datos_personales p
    INNER JOIN licencias_conducir lc ON lc.id_datos_personales = p.id
    INNER JOIN datos_laborales l ON l.id = p.id;`);

  // compromisos (MANY PER PROFILE)
  const [compromisos] = await pool.query(`SELECT p.id AS id_perfil, 
        p.nombre_completo,
		    l.jefe_inmediato AS correo_jefe_inmediato,
		    c.fecha_vencimiento AS vencimiento_compromiso,
		    c.descripcion AS descripcion_compromiso
    FROM datos_personales p
    INNER JOIN datos_laborales l ON p.id = l.id
    INNER JOIN datos_seguridad_social s ON s.id = p.id
    INNER JOIN compromisos c ON c.id_Datos_seguridad_social = s.id;`);

  //personal talento humano (si es que se encuentra algun cargo de talento humano en los perfiles registrados)
  const [talento_humano] = await pool.query(`SELECT l.correo_corporativo 
    FROM datos_laborales l
    WHERE l.cargo LIKE '%talento humano%'`);
  if (one_per_profile_event_rows.length > 0) {
    for (const r of one_per_profile_event_rows) {
      //cumpleaños
      if (
        //un dia de anticipacion
        differenceWithoutYEarMeaning(r.fecha_nacimiento) == 1
      ) {
        if (talento_humano.length > 0) {
          for (const th of talento_humano) {
            try {
              await mailer.sendMail({
                from: process.env.GMAIL_USER,
                to: th.correo_corporativo,
                subject: `Recordatorio de cumpleaños - Proeza`,
                text: `Saludos Cordiales, el el cumpleaños de ${r.nombre_completo} es mañana. Por favor, toma en cuenta este recordatorio`,
              });
            } catch (e) {
              console.log(e);
            }
          }
        }
      }
      //aniversario de ingreso
      if (
        //un dia de anticipacion
        differenceWithoutYEarMeaning(r.fecha_ingreso) == 1
      ) {
        if (talento_humano.length > 0) {
          for (const th of talento_humano) {
            try {
              await mailer.sendMail({
                from: process.env.GMAIL_USER,
                to: th.correo_corporativo,
                subject: `Recordatorio de aniversario de ingreso - Proeza`,
                text: `Saludos Cordiales, el el aniversario de ingreso a la empresa de ${r.nombre_completo} es mañana. Por favor, toma en cuenta este recordatorio`,
              });
            } catch (e) {
              console.log(e);
            }
          }
        }
      }
      if (
        r.vencimiento_ci > today &&
        (differenceInDays(r.vencimiento_ci, today) == 30 ||
          differenceInDays(r.vencimiento_ci, today) == 10)
      ) {
        //vencimiento de carnet
        if (talento_humano.length > 0) {
          for (const th of talento_humano) {
            if (th.correo_corporativo != r.correo_corporativo) {
              try {
                await mailer.sendMail({
                  from: process.env.GMAIL_USER,
                  to: th.correo_corporativo,
                  subject: `Recordatorio de vencimiento de carnet - Proeza`,
                  text: `Saludos Cordiales, el carnet de ${r.nombre_completo} tiene vigencia hasta el ${r.vencimiento_ci}. Por favor, toma en cuenta este recordatorio`,
                });
              } catch (e) {
                console.log(e);
              }
            }
          }
        }
        try {
          await mailer.sendMail({
            from: process.env.GMAIL_USER,
            to: r.correo_corporativo,
            subject: `Recordatorio de vencimiento de carnet - Proeza`,
            text: `Saludos Cordiales, ${r.nombre_completo}. Te recordamos que tu carnet tiene vigencia hasta el ${r.vencimiento_ci}. Por favor, toma en cuenta este recordatorio`,
          });
        } catch (e) {
          console.log(e);
        }
      }
      //vencimiento de contrato
      if (
        r.vencimiento_contrato > today &&
        (differenceInDays(r.vencimiento_contrato, today) == 30 ||
          differenceInDays(r.vencimiento_contrato, today) == 15 ||
          differenceInDays(r.vencimiento_contrato, today) == 10)
      ) {
        if (talento_humano.length > 0) {
          for (const th of talento_humano) {
            if (th.correo_corporativo != r.correo_jefe_inmediato) {
              try {
                await mailer.sendMail({
                  from: process.env.GMAIL_USER,
                  to: th.correo_corporativo,
                  subject: `Recordatorio de vencimiento de contrato - Proeza`,
                  text: `Saludos Cordiales, el contrato de ${r.nombre_completo} 
                  tiene vigencia hasta el ${r.vencimiento_contrato}. Como miembro de talento humano, por favor, toma en cuenta este recordatorio`,
                });
              } catch (e) {
                console.log(e);
              }
            }
          }
        }
        try {
          await mailer.sendMail({
            from: process.env.GMAIL_USER,
            to: r.correo_jefe_inmediato,
            subject: `Recordatorio de vencimiento de contrato - Proeza`,
            text: `Saludos Cordiales, el contrato de ${r.nombre_completo} 
            tiene vigencia hasta el ${r.vencimiento_contrato}. Por favor, toma en cuenta este recordatorio`,
          });
        } catch (e) {
          console.log(e);
        }
      }
    }
  }
  //vencimiento de licencias
  if (licencias.length > 0) {
    for (const r of licencias) {
      if (
        r.vencimiento_licencia > today &&
        (differenceInDays(r.vencimiento_licencia, today) == 30 ||
          differenceInDays(r.vencimiento_licencia, today) == 10)
      ) {
        if (talento_humano.length > 0) {
          for (const th of talento_humano) {
            if (th.correo_corporativo != r.correo_corporativo) {
              try {
                await mailer.sendMail({
                  from: process.env.GMAIL_USER,
                  to: th.correo_corporativo,
                  subject: `Recordatorio de vencimiento de licencia de conducir - Proeza`,
                  text: `Saludos Cordiales, la licencia de ${r.nombre_completo} de tipo: ${r.tipo_licencia}, 
                  con numero: ${r.numero_licencia} tiene vigencia hasta el ${r.vencimiento_licencia}. Por favor, toma en cuenta este recordatorio`,
                });
              } catch (e) {
                console.log(e);
              }
            }
          }
        }
        try {
          await mailer.sendMail({
            from: process.env.GMAIL_USER,
            to: r.correo_corporativo,
            subject: `Recordatorio de vencimiento de licencia de conducir - Proeza`,
            text: `Saludos Cordiales, ${r.nombre_completo}. Te recordamos que tu licencia de tipo: ${r.tipo_licencia}, 
            con numero: ${r.numero_licencia} tiene vigencia hasta el ${r.vencimiento_licencia}. Por favor, toma en cuenta este recordatorio`,
          });
        } catch (e) {
          console.log(e);
        }
      }
    }
  }
  //vencimiento de compromisos
  if (compromisos.length > 0) {
    for (const r of compromisos) {
      if (
        r.vencimiento_compromiso != null &&
        r.vencimiento_compromiso > today &&
        (differenceInDays(r.vencimiento_compromiso, today) == 10 ||
          differenceInDays(r.vencimiento_compromiso, today) == 5)
      ) {
        if (talento_humano.length > 0) {
          for (const th of talento_humano) {
            if (th.correo_corporativo != r.correo_jefe_inmediato) {
              try {
                await mailer.sendMail({
                  from: process.env.GMAIL_USER,
                  to: th.correo_corporativo,
                  subject: `Recordatorio de vencimiento de compromiso - Proeza`,
                  text: `Saludos Cordiales, el compromiso de ${r.nombre_completo} con descripcion: ${r.descripcion_compromiso}
                 tiene vigencia hasta el ${r.vencimiento_compromiso}. Por favor, toma en cuenta este recordatorio`,
                });
              } catch (e) {
                console.log(e);
              }
            }
          }
        }
        try {
          await mailer.sendMail({
            from: process.env.GMAIL_USER,
            to: r.correo_jefe_inmediato,
            subject: `Recordatorio de vencimiento de compromiso - Proeza`,
            text: `Saludos Cordiales, el compromiso de ${r.nombre_completo} con descripcion: ${r.descripcion_compromiso}
                 tiene vigencia hasta el ${r.vencimiento_compromiso}. Por favor, toma en cuenta este recordatorio`,
          });
        } catch (e) {
          console.log(e);
        }
      } else continue;
    }
  }
}

function startReminders() {
  cron.schedule("0 8 * * *", () => sendReminders().catch(console.error), {
    timezone: "America/La_Paz",
  });
}
module.exports = { startReminders };
