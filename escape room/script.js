alert("JavaScript funziona!");
// Punto 3: Individua gli elementi HTML
const campoCodice = document.getElementById("codice");
const pulsanteVerifica = document.getElementById("verificaBtn");
const messaggio = document.getElementById("messaggio");
const pulsanteSuccessivo = document.getElementById("successivo");

// Punto 5: Scegli il codice segreto di 4 caratteri
const codiceSegreto = "8573";

// Punto 4: Reagisci al clic su "Inserisci codice"
pulsanteVerifica.addEventListener("click", function() {
  // Punto 5: Leggi e confronta il codice
  const codiceInserito = campoCodice.value;

  if (codiceInserito === codiceSegreto) {
    // Punto 6: Mostra il risultato positivo
    messaggio.textContent = "Codice corretto";
    messaggio.style.color = "lime";
    // Punto 7: Sblocca il pulsante successivo
    pulsanteSuccessivo.disabled = false;
  } else {
    // Punto 6: Mostra il risultato negativo
    messaggio.textContent = "Codice errato";
    messaggio.style.color = "red";
    // Punto 7: Blocca il pulsante successivo
    pulsanteSuccessivo.disabled = true;
  }
});

// Punto 9: Apri la pagina successiva al clic
pulsanteSuccessivo.addEventListener("click", function() {
  window.location.href = "pagina2.html";
});