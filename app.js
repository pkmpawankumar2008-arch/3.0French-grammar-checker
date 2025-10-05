// --- Grammar Rule Data ---
const grammar = {
    masculineNouns: ['problème', 'livre', 'ordinateur', 'téléphone', 'bureau', 'cinéma', 'film', 'magasin', 'écran', 'restaurant'],
    feminineNouns: ['table', 'chaise', 'voiture', 'maison', 'école', 'librairie', 'bibliothèque', 'histoire', 'phrase', 'page'],
    irregularVerbs: {
        être: {je:"suis", tu:"es", il:"est", elle:"est", nous:"sommes", vous:"êtes", ils:"sont", elles:"sont"},
        avoir: {je:"ai", "j'":"ai", tu:"as", il:"a", elle:"a", nous:"avons", vous:"avez", ils:"ont", elles:"ont"},
        aller: {je:"vais", tu:"vas", il:"va", elle:"va", nous:"allons", vous:"allez", ils:"vont", elles:"vont"}
    },
    accentRules: [
        { incorrect:"eleve", correct:"élève" }, { incorrect:"hotel", correct:"hôtel" },
        { incorrect:"theatre", correct:"théâtre" }, { incorrect:"ecole", correct:"école" },
        { incorrect:"etudiant", correct:"étudiant" }, { incorrect:"francais", correct:"français" },
        { incorrect:"cinema", correct:"cinéma" }, { incorrect:"bibliotheque", correct:"bibliothèque" }
    ],
    falseFriends: [
        { french: "actuellement", correct: "currently", note: "not 'actually'" },
        { french: "librairie", correct: "bookstore", note: "not 'library'" },
        { french: "présenter", correct: "to introduce", note: "not 'to present'" },
        { french: "préservatif", correct: "condom", note: "not 'preservative'" }
    ],
    adjectiveEndings: ['e','es','s'] // for agreement check simplification
};

const grammarTipsHtml = `
<h2>Conseils pour éviter les erreurs fréquentes</h2>
<ul>
    <li><strong>Accord du genre</strong> : 'le problème', mais 'la table' (voir l'article du nom)</li>
    <li><strong>Accord de l'adjectif</strong> : L'adjectif prend la marque du genre et du nombre. Ex : 'des maisons blanches'</li>
    <li><strong>Conjugaison</strong> : Faites attention aux verbes irréguliers (être, avoir, aller...)</li>
    <li><strong>Faux-amis</strong> : 'Librairie' signifie 'bookstore', pas 'library'</li>
    <li><strong>Accents</strong> : Beaucoup de mots changent de sens sans accent !</li>
</ul>
`;

const exampleSamples = [
    {
        title: "Texte avec erreurs de genre",
        content:
            "La problème avec mon ordinateur est que la écran ne marche pas. Je dois aller à un magasin pour acheter une nouveau ordinateur.",
        description: "Genres des noms et articles incorrects."
    },
    {
        title: "Texte avec erreurs verbales",
        content:
            "Hier, je suis allé au cinéma avec mes amis. Nous avons regarder un film très intéressant. Il était très amusant et nous avons beaucoup ris.",
        description: "Erreurs de conjugaison ou accord."
    }
];
const sampleHtml = exampleSamples
    .map(
        s =>
            `<h3>${s.title}</h3><div class="sample"><em>${s.description}:</em><br><code>${s.content}</code></div>`
    )
    .join("");

// --- UI Tabs + Theme ---
(function initTabs() {
    const tabs = document.querySelectorAll(".tab"), sections = document.querySelectorAll(".tab-content");
    tabs.forEach(tab => tab.onclick = e => {
        tabs.forEach(t => t.classList.remove("active"));
        sections.forEach(s => s.classList.remove("active"));
        tab.classList.add("active");
        document.getElementById(tab.dataset.tab).classList.add("active");
    });
    document.getElementById("tips").innerHTML = grammarTipsHtml;
    document.getElementById("samples").innerHTML = sampleHtml;
})();

// Dark mode toggle
document.getElementById("toggle-theme").onclick = function () {
    document.body.classList.toggle("dark");
};

// --- Core Grammar Checking Logic ---
function highlight(text, start, end, cssClass) {
    return (
        text.slice(0, start) +
        `<span class="highlight ${cssClass}">${text.slice(start, end)}</span>` +
        text.slice(end)
    );
}

function grammarCheck(text) {
    let corrections = [];
    let output = text;
    let offset = 0; // Correction of indices after insertions

    // Gender agreement: basic article/noun check
    grammar.masculineNouns.forEach(word => {
        let reg = new RegExp(`\\b(la|une)\\s+${word}\\b`, "gi");
        let m;
        while ((m = reg.exec(output))) {
            corrections.push({
                type: "grammar",
                from: m.index,
                to: m.index + m[0].length,
                msg: `Erreur d'accord du genre pour <strong>${word}</strong>: utilisez <b>le</b> ou <b>un</b>.`
            });
        }
    });
    grammar.feminineNouns.forEach(word => {
        let reg = new RegExp(`\\b(le|un)\\s+${word}\\b`, "gi");
        let m;
        while ((m = reg.exec(output))) {
            corrections.push({
                type: "grammar",
                from: m.index,
                to: m.index + m[0].length,
                msg: `Erreur d'accord du genre pour <strong>${word}</strong>: utilisez <b>la</b> ou <b>une</b>.`
            });
        }
    });

    // Adjective ending agreement: looks for fem/plural - not very deep, demo purpose
    let adjReg = /\b([a-z]+)s+([a-z]{3,})e?\b/gi;
    let match;
    while ((match = adjReg.exec(output))) {
        // If the first word is une/maison(s)/voiture and second does not agree
        if (
            ['une','la','les','maison','voiture','maisons','voitures'].includes(match[1].toLowerCase()) &&
            !(match[2].endsWith('e') || match[2].endsWith('es') || match[2].endsWith('s'))
        ) {
            corrections.push({
                type: "grammar",
                from: match.index,
                to: match.index + match[0].length,
                msg: `Vérifiez l'accord de l'adjectif: prob. manque 'e', 's', ou 'es'.`
            });
        }
    }

    // Verb (être, avoir, aller) conjugation for je/tu/nous/vous/ils
    Object.keys(grammar.irregularVerbs).forEach(vb => {
        Object.entries(grammar.irregularVerbs[vb]).forEach(([subj, form]) => {
            let re = new RegExp(`\\b${subj}\\s+${vb}\\b`, "i");
            let m = re.exec(output);
            if (m && !new RegExp(`\\b${subj}\\s+${form}\\b`, "i").test(output)) {
                corrections.push({
                    type: "conjugation",
                    from: m.index,
                    to: m.index + m[0].length,
                    msg: `La conjugaison de <b>${vb}</b> n'est pas correcte après '${subj}'. Utilisez: '${subj} ${form}'`
                });
            }
        });
    });

    // Accent rules
    grammar.accentRules.forEach(({incorrect, correct}) => {
        let reg = new RegExp(`\\b${incorrect}\\b`, "gi");
        let m;
        while((m = reg.exec(output))){
            corrections.push({
                type: "accent",
                from: m.index,
                to: m.index + m[0].length,
                msg: `Manque d'accent: <b>${incorrect}</b> → <b>${correct}</b>`
            });
        }
    });

    // False Friends: show a "cultural" warning, just highlight
    grammar.falseFriends.forEach(faux => {
        let reg = new RegExp(`\\b${faux.french}\\b`, "gi");
        let m;
        while((m = reg.exec(output))){
            corrections.push({
                type:'false-friend',
                from: m.index,
                to: m.index + m[0].length,
                msg: `<b>${faux.french}</b> semble un faux-ami : signifie '${faux.correct}' (${faux.note}).`
            });
        }
    });

    // Prepositions for countries (demo: en France, au Canada)
    if (output.match(/\ben Canada\b/i)) {
        let idx = output.indexOf("en Canada");
        if (idx >= 0)
            corrections.push({ type: "grammar", from: idx, to: idx + 9, msg: "Utilisez <b>au Canada</b>, pas 'en Canada'" });
    }
    if (output.match(/\bau France\b/i)) {
        let idx = output.indexOf("au France");
        if (idx >= 0)
            corrections.push({ type: "grammar", from: idx, to: idx + 9, msg: "Utilisez <b>en France</b>, pas 'au France'" });
    }

    // Display highlighting (from last to first, so indexes are not shifted)
    corrections.sort((a, b) => b.from - a.from).forEach(c => {
        output = highlight(output, c.from, c.to, c.type);
    });

    return { html: output, details: corrections };
}

// --- UI Interaction ---
document.getElementById("check").onclick = () => {
    const input = document.getElementById("input").value;
    const stats = getStats(input);
    const { html, details } = grammarCheck(input);
    let errorBlocks = "";
    details.forEach(e =>
        errorBlocks += `<div id="error-detail" class="${e.type}">${e.msg}</div>`
    );
    document.getElementById("output").innerHTML = `<div>${html}</div>${errorBlocks}`;
    document.getElementById("stats").textContent =
        `${stats.words} mots, ${stats.sentences} phrases, ${stats.chars} caractères`;
};
document.getElementById("input").oninput = function() {
    const stats = getStats(this.value);
    document.getElementById("stats").textContent = `${stats.words} mots, ${stats.sentences} phrases, ${stats.chars} caractères`;
    document.getElementById("output").innerHTML = "";
};
document.getElementById("input").onkeydown = function(e) {
    if (e.ctrlKey && e.key === 'Enter') document.getElementById("check").click();
};

// --- Statistics Helper ---
function getStats(txt) {
    return {
        words: (txt.match(/\bw+\b/g) || []).length,
        sentences: (txt.match(/[.!?]/g) || []).length,
        chars: txt.length
    };
}

// -- Sample click-to-fill
document.querySelectorAll("#samples code").forEach(el => {
    el.onclick = () => {
        document.getElementById("input").value = el.textContent;
        document.getElementById("check").click();
    };
});
