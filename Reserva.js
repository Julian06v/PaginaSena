const SUPABASE_URL = "https://jhdmgxultaoygdpsfxyp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_S6H2dOQigmX1TRM2ysOdVQ_9j6qaAtq";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

document.addEventListener("DOMContentLoaded", function () {

    emailjs.init("YMAEtmHkJPnUgIWSP");

    const form = document.getElementById("reserva-form");

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("name").value;
        const telefono = document.getElementById("Telefono").value;
        const correo = document.getElementById("CorreoElectronico").value;
        const pelicula = document.getElementById("Movie").value;
        const fecha = document.getElementById("Fecha").value;
        const hora = document.getElementById("Hora").value;
        const boletos = document.getElementById("Cantidaddeboletos").value;

        if (!name || !telefono || !correo || !pelicula || !fecha || !hora || !boletos) {
            alert("Por favor completa todos los campos.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(correo)) {
            alert("Ingresa un correo válido.");
            return;
        }

        const reserva = {
            nombre: name,
            telefono: telefono,
            correo: correo,
            pelicula: pelicula,
            fecha: fecha,
            hora: hora,
            boletos: Number(boletos)
        };

        const submitBtn = form.querySelector('input[type="submit"]');
        submitBtn.disabled = true;

        const { error: dbError } = await supabaseClient
            .from("reservas")
            .insert([{
                nombre: reserva.nombre,
                telefono: reserva.telefono,
                correo: reserva.correo,
                pelicula: reserva.pelicula,
                fecha: reserva.fecha,
                hora: reserva.hora,
                cantidad_boletos: reserva.boletos
            }]);

        if (dbError) {
            console.error("Error al guardar en Supabase:", dbError);
            alert("Hubo un error al guardar tu reserva. Intenta de nuevo.");
            submitBtn.disabled = false;
            return;
        }

        emailjs.send("service_ylh1o79", "template_u7brbm6", reserva)
            .then(function () {
                alert(`¡Reserva confirmada!\n\nNombre: ${reserva.nombre}\nPelícula: ${reserva.pelicula}`);
                form.reset();
            })
            .catch(function (error) {
                alert("Tu reserva se guardó correctamente, pero hubo un error al enviar el correo de confirmación.");
                console.error("EmailJS error:", error);
            })
            .finally(function () {
                submitBtn.disabled = false;
            });
    });

});