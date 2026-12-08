const SUPABASE_URL = "https://jhdmgxultaoygdpsfxyp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_S6H2dOQigmX1TRM2ysOdVQ_9j6qaAtq";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

document.addEventListener("DOMContentLoaded", async function () {

    emailjs.init("YMAEtmHkJPnUgIWSP");

    const $ = id => document.getElementById(id);
    const form = $("reserva-form");
    const params = new URLSearchParams(location.search);
    const codigo = params.get("v");

    // Comprobante: se muestra al confirmar y al escanear el QR (verifica contra la base de datos)
    if (codigo) {
        form.remove();
        const { data } = await supabaseClient.from("reservas")
            .select("nombre,pelicula,fecha,hora,asiento").eq("codigo", codigo).order("asiento");
        if (!data?.length) {
            $("comprobante").innerHTML = "<h2>Reserva no válida</h2><p>No existe ninguna reserva con este código.</p>";
            return;
        }
        const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
        const qr = qrcode(0, "M");
        qr.addData(location.href);
        qr.make();
        $("comprobante").innerHTML = `<h2>Reserva confirmada</h2>
            <p><b>Código:</b> ${codigo}</p>
            <p><b>Nombre:</b> ${esc(data[0].nombre)}</p>
            <p><b>Película:</b> ${esc(data[0].pelicula)}</p>
            <p><b>Fecha:</b> ${esc(data[0].fecha)} · ${esc(data[0].hora.slice(0, 5))}</p>
            <p><b>Asientos:</b> ${data.map(r => esc(r.asiento)).join(", ")}</p>
            ${qr.createSvgTag(4)}`;
        return;
    }

    if (!params.get("pelicula")) return location.replace("index.html");
    $("Movie").value = params.get("pelicula");
    $("Fecha").min = new Date().toLocaleDateString("sv");

    async function cargarAsientos() {
        $("asientos").innerHTML = "";
        if (!$("Fecha").value || !$("Hora").value) return;
        const { data, error } = await supabaseClient.from("reservas").select("asiento")
            .match({ pelicula: $("Movie").value, fecha: $("Fecha").value, hora: $("Hora").value });
        if (error) return alert("No se pudo cargar la sala: " + error.message);
        const ocupados = data.map(r => r.asiento);
        $("asientos").innerHTML = [..."ABCDEF"].flatMap(f => [1, 2, 3, 4, 5, 6, 7, 8].map(n => f + n))
            .map(s => `<button type="button"${ocupados.includes(s) ? ' class="ocupado" disabled' : ""}>${s}</button>`).join("");
    }

    $("Fecha").onchange = $("Hora").onchange = cargarAsientos;
    $("asientos").onclick = e => e.target.closest("button")?.classList.toggle("sel");

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const asientos = [...document.querySelectorAll("#asientos .sel")].map(b => b.textContent);
        if (!asientos.length) return alert("Elige al menos un asiento.");

        const reserva = {
            nombre: $("name").value,
            telefono: $("Telefono").value,
            correo: $("CorreoElectronico").value,
            pelicula: $("Movie").value,
            fecha: $("Fecha").value,
            hora: $("Hora").value
        };
        const codigo = crypto.randomUUID().slice(0, 8).toUpperCase();

        const submitBtn = form.querySelector('input[type="submit"]');
        submitBtn.disabled = true;

        // Una fila por asiento en un solo insert: el índice único de la base de datos
        // rechaza el asiento ya tomado y no se guarda ninguno de la reserva.
        const { error: dbError } = await supabaseClient.from("reservas")
            .insert(asientos.map(asiento => ({ ...reserva, asiento, codigo, cantidad_boletos: asientos.length })));

        if (dbError) {
            console.error("Error al guardar en Supabase:", dbError);
            alert(dbError.code === "23505"
                ? "Alguien acaba de reservar uno de esos asientos. Elige otros."
                : "Hubo un error al guardar tu reserva. Intenta de nuevo.");
            submitBtn.disabled = false;
            return cargarAsientos();
        }

        await emailjs.send("service_ylh1o79", "template_u7brbm6",
            {
                ...reserva, boletos: asientos.length, asientos: asientos.join(", "), codigo,
                total: (asientos.length * 14000).toLocaleString("es-CO"),
                imagen: "https://raw.githubusercontent.com/Julian06v/PaginaSena/main/" + params.get("img"),
                comprobante: location.origin + location.pathname + "?v=" + codigo
            })
            .catch(error => {
                alert("Tu reserva se guardó correctamente, pero hubo un error al enviar el correo de confirmación.");
                console.error("EmailJS error:", error);
            });
        location.search = "?v=" + codigo;
    });

});
