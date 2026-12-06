// ===== Challenge : données =====
// Une course contre la montre en deux épreuves (niveau 5e) :
//   1. 5 questions à choix tirées dans QUESTIONS (une par type, types tirés au hasard) ;
//   2. 3 chaînes à construire dans le labo : une de chaque niveau de CHAINES, dans l'ordre.
// Pénalités : PENALITE.faux secondes par réponse fausse (ou « Valider » raté),
//             PENALITE.passer secondes par question passée (ou chaîne changée).
//
// Écriture des textes : {c:…} consommée, {p:…} produite, {o:…} nom d'objet, {s:…} mot clé
// (source, renouvelable), {n:…} négation, {f:electrique} → « énergie électrique » dans sa couleur.
// Réponses : 'f:<forme>' (flèche d'énergie) ou 'o:<source ou convertisseur>' (icône + nom du labo).
// Chaîne à compléter (type « cache ») : 's:<source>', 'c:<convertisseur>', 'f:<forme>' ou 'f:<forme>+<forme>' (fourche), '?'.
// Énergie produite : la bonne réponse est toujours l'énergie utile ; les deux mauvaises ne sont jamais
// une autre énergie produite par l'objet (on est sûr qu'elles sont fausses).
(function () {
  'use strict';

  var PENALITE = { faux: 5, passer: 10 };

  var QUESTIONS = [
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la lampe} ?', bon: 'f:electrique', faux: ['f:lumineuse', 'f:chimique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le radiateur} ?', bon: 'f:electrique', faux: ['f:thermique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le grille-pain} ?', bon: 'f:electrique', faux: ['f:thermique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le réfrigérateur} ?', bon: 'f:electrique', faux: ['f:thermique', 'f:chimique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le sèche-cheveux} ?', bon: 'f:electrique', faux: ['f:thermique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le ventilateur} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:chimique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le moteur électrique} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la télévision} ?', bon: 'f:electrique', faux: ['f:lumineuse', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la pile} ?', bon: 'f:chimique', faux: ['f:electrique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le panneau solaire} ?', bon: 'f:lumineuse', faux: ['f:electrique', 'f:thermique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:l\'éolienne} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:thermique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la dynamo de vélo} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le barrage hydraulique} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:chimique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la bougie} ?', bon: 'f:chimique', faux: ['f:lumineuse', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le briquet} ?', bon: 'f:chimique', faux: ['f:thermique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le feu de camp} ?', bon: 'f:chimique', faux: ['f:thermique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la gazinière} ?', bon: 'f:chimique', faux: ['f:thermique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le moteur thermique} ?', bon: 'f:chimique', faux: ['f:mecanique', 'f:electrique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:l\'être humain} ?', bon: 'f:chimique', faux: ['f:mecanique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la plante} ?', bon: 'f:lumineuse', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la lampe} ?', bon: 'f:lumineuse', faux: ['f:electrique', 'f:mecanique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le radiateur} ?', bon: 'f:thermique', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le grille-pain} ?', bon: 'f:thermique', faux: ['f:electrique', 'f:mecanique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le réfrigérateur} ?', bon: 'f:thermique', faux: ['f:electrique', 'f:mecanique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le sèche-cheveux} ?', bon: 'f:thermique', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le ventilateur} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le moteur électrique} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la télévision} ?', bon: 'f:lumineuse', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la pile} ?', bon: 'f:electrique', faux: ['f:chimique', 'f:thermique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le panneau solaire} ?', bon: 'f:electrique', faux: ['f:lumineuse', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:l\'éolienne} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la dynamo de vélo} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:thermique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le barrage hydraulique} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:thermique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la bougie} ?', bon: 'f:lumineuse', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le briquet} ?', bon: 'f:thermique', faux: ['f:chimique', 'f:mecanique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le feu de camp} ?', bon: 'f:thermique', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la gazinière} ?', bon: 'f:thermique', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le moteur thermique} ?', bon: 'f:mecanique', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:l\'être humain} ?', bon: 'f:mecanique', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la plante} ?', bon: 'f:chimique', faux: ['f:lumineuse', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le Soleil} ?', bon: 'f:lumineuse', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le vent} ?', bon: 'f:mecanique', faux: ['f:thermique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:l\'eau} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le charbon} ?', bon: 'f:chimique', faux: ['f:mecanique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le pétrole} ?', bon: 'f:chimique', faux: ['f:thermique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:l\'uranium} ?', bon: 'f:nucleaire', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:les aliments} ?', bon: 'f:chimique', faux: ['f:nucleaire', 'f:electrique'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:vent', faux: ['o:eolienne', 'o:humain'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:soleil', faux: ['o:photovoltaique', 'o:briquet'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:eau', faux: ['o:barrage', 'o:television'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:petrole', faux: ['o:voiture', 'o:gaziniere'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:aliments', faux: ['o:humain', 'o:plante'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:charbon', faux: ['o:radiateur', 'o:ventilateur'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:eolienne', faux: ['o:vent', 'o:soleil'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:photovoltaique', faux: ['o:soleil', 'o:charbon'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:barrage', faux: ['o:eau', 'o:uranium'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:pile', faux: ['o:petrole', 'o:vent'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:plante', faux: ['o:soleil', 'o:eau'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:lampe', faux: ['o:terre', 'o:charbon'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:soleil', faux: ['o:charbon', 'o:petrole'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:vent', faux: ['o:uranium', 'o:charbon'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:eau', faux: ['o:petrole', 'o:uranium'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:terre', faux: ['o:charbon', 'o:uranium'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:vent', faux: ['o:petrole', 'o:charbon'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:charbon', faux: ['o:soleil', 'o:vent'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:petrole', faux: ['o:eau', 'o:terre'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:uranium', faux: ['o:soleil', 'o:eau'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:petrole', faux: ['o:vent', 'o:soleil'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:uranium', faux: ['o:terre', 'o:vent'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:vent', 'f:mecanique', '?', 'f:electrique'], bon: 'o:eolienne', faux: ['o:photovoltaique', 'o:pile'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', '?', 'f:electrique'], bon: 'o:photovoltaique', faux: ['o:eolienne', 'o:plante'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:eau', 'f:mecanique', '?', 'f:electrique'], bon: 'o:barrage', faux: ['o:photovoltaique', 'o:radiateur'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', '?', 'f:chimique'], bon: 'o:plante', faux: ['o:photovoltaique', 'o:bougie'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:aliments', 'f:chimique', '?', 'f:mecanique+thermique'], bon: 'o:humain', faux: ['o:pile', 'o:ventilateur'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:petrole', 'f:chimique', '?', 'f:mecanique+thermique'], bon: 'o:voiture', faux: ['o:moteurelec', 'o:eolienne'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:chimique', '?', 'f:electrique'], bon: 'o:pile', faux: ['o:photovoltaique', 'o:lampe'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:electrique', '?', 'f:lumineuse+thermique'], bon: 'o:lampe', faux: ['o:bougie', 'o:radiateur'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:electrique', '?', 'f:mecanique+thermique'], bon: 'o:ventilateur', faux: ['o:voiture', 'o:radiateur'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:chimique', '?', 'f:lumineuse+thermique'], bon: 'o:bougie', faux: ['o:lampe', 'o:pile'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:electrique', '?', 'f:thermique+mecanique'], bon: 'o:sechecheveux', faux: ['o:humain', 'o:lampe'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:mecanique', '?', 'f:electrique'], bon: 'o:dynamo', faux: ['o:pile', 'o:photovoltaique'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:vent', 'f:mecanique', '?', 'f:electrique', 'c:lampe', 'f:lumineuse'], bon: 'o:eolienne', faux: ['o:photovoltaique', 'o:pile'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', '?', 'f:electrique', 'c:radiateur', 'f:thermique'], bon: 'o:photovoltaique', faux: ['o:plante', 'o:barrage'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:eau', 'f:mecanique', '?', 'f:electrique', 'c:ventilateur', 'f:mecanique'], bon: 'o:barrage', faux: ['o:photovoltaique', 'o:humain'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', 'c:photovoltaique', 'f:electrique', '?', 'f:lumineuse+thermique'], bon: 'o:lampe', faux: ['o:plante', 'o:bougie'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:vent', 'f:mecanique', 'c:eolienne', 'f:electrique', '?', 'f:mecanique+thermique'], bon: 'o:moteurelec', faux: ['o:voiture', 'o:humain'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:aliments', 'f:chimique', 'c:humain', 'f:mecanique', '?', 'f:electrique'], bon: 'o:dynamo', faux: ['o:pile', 'o:photovoltaique'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', 'c:plante', 'f:chimique', '?', 'f:thermique+lumineuse'], bon: 'o:feudecamp', faux: ['o:radiateur', 'o:photovoltaique'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:eau', 'f:mecanique', 'c:barrage', 'f:electrique', '?', 'f:thermique'], bon: 'o:radiateur', faux: ['o:pile', 'o:gaziniere'] },
    { type: 'intrus', q: 'Lequel de ces objets {n:ne} {c:consomme} {n:pas} d\'{f:electrique} ?', bon: 'o:pile', faux: ['o:lampe', 'o:radiateur'] },
    { type: 'intrus', q: 'Lequel de ces objets {n:ne} {c:consomme} {n:pas} d\'{f:electrique} ?', bon: 'o:bougie', faux: ['o:ventilateur', 'o:television'] },
    { type: 'intrus', q: 'Lequel de ces objets {n:ne} {c:consomme} {n:pas} d\'{f:electrique} ?', bon: 'o:photovoltaique', faux: ['o:grillepain', 'o:frigo'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:electrique} ?', bon: 'o:eolienne', faux: ['o:ventilateur', 'o:lampe'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:electrique} ?', bon: 'o:pile', faux: ['o:radiateur', 'o:television'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:electrique} ?', bon: 'o:dynamo', faux: ['o:sechecheveux', 'o:moteurelec'] },
    { type: 'intrus', q: 'Lequel de ces objets {c:consomme} de l\'{f:chimique} ?', bon: 'o:gaziniere', faux: ['o:radiateur', 'o:photovoltaique'] },
    { type: 'intrus', q: 'Lequel de ces objets {c:consomme} de l\'{f:chimique} ?', bon: 'o:voiture', faux: ['o:moteurelec', 'o:eolienne'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:mecanique} ?', bon: 'o:ventilateur', faux: ['o:lampe', 'o:radiateur'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:lumineuse} ?', bon: 'o:bougie', faux: ['o:radiateur', 'o:pile'] },
    { type: 'intrus', q: 'Lequel de ces objets {c:consomme} de l\'{f:lumineuse} ?', bon: 'o:plante', faux: ['o:lampe', 'o:bougie'] }
  ];

  // ----- Épreuve 2 : chaînes à construire (15 par niveau, une tirée par niveau) -----
  var A = window.Activites;
  var TOUTES = ['thermique', 'lumineuse', 'mecanique', 'chimique', 'electrique', 'nucleaire'];
  var RENOUV = ['source:soleil', 'source:vent', 'source:eau', 'source:terre', 'source:lune', 'source:bois'];
  var NON_RENOUV = ['source:charbon', 'source:petrole', 'source:gaz', 'source:uranium'];
  var CHAUFFAGE = ['conv:radiateur', 'conv:chaudiere', 'conv:solairethermique'];
  // Le chemin passe-t-il par ce convertisseur ?
  function passe(path, id) { return path.some(function (t) { return t.kind === 'conv' && t.ref === id; }); }
  function relie(p, src, fin) { return A.relie(p, src, fin).length > 0; }

  var CHAINES = [
    // ★ Niveau 1 : un seul convertisseur (depuis sa source, ou seul avec l'énergie qu'il consomme)
    [
      { tache: 'Produis de l\'{f:electrique} grâce au {o:vent}.',
        sources: ['vent', 'soleil', 'charbon'], convs: ['eolienne', 'photovoltaique', 'radiateur', 'pile', 'lampe'],
        verifier: function (p) { return relie(p, 'source:vent', ['fleche:electrique']); } },
      { tache: 'Produis de l\'{f:electrique} grâce au {o:Soleil}.',
        sources: ['soleil', 'vent', 'eau'], convs: ['photovoltaique', 'solairethermique', 'eolienne', 'plante', 'lampe'],
        verifier: function (p) { return relie(p, 'source:soleil', ['fleche:electrique']); } },
      { tache: 'Produis de l\'{f:electrique} grâce à l\'{o:eau} d\'une rivière.',
        sources: ['eau', 'vent', 'soleil', 'charbon'], convs: ['barrage', 'photovoltaique', 'radiateur', 'ventilateur'],
        verifier: function (p) { return relie(p, 'source:eau', ['fleche:electrique']); } },
      { tache: 'Construis la chaîne d\'une {o:plante}, depuis sa source.',
        sources: ['soleil', 'eau', 'charbon', 'terre'], convs: ['plante', 'photovoltaique', 'bougie', 'lampe'],
        verifier: function (p) { return relie(p, 'source:soleil', ['conv:plante', 'fleche:chimique']); } },
      { tache: 'Fais avancer un cycliste : construis la chaîne de l\'{o:être humain}, depuis sa source.',
        sources: ['aliments', 'vent', 'petrole', 'soleil'], convs: ['humain', 'voiture', 'ventilateur', 'plante'],
        verifier: function (p) { return relie(p, 'source:aliments', ['conv:humain', 'fleche:mecanique']); } },
      { tache: 'Fais chauffer une casserole sur la {o:gazinière}, depuis sa source.',
        sources: ['gaz', 'uranium', 'vent', 'soleil'], convs: ['gaziniere', 'radiateur', 'solairethermique', 'lampe'],
        verifier: function (p) { return relie(p, 'source:gaz', ['conv:gaziniere', 'fleche:thermique']); } },
      { tache: 'Chauffe l\'eau de la douche avec un {o:panneau solaire thermique}, depuis sa source.',
        sources: ['soleil', 'vent', 'gaz'], convs: ['solairethermique', 'photovoltaique', 'radiateur', 'plante'],
        verifier: function (p) { return relie(p, 'source:soleil', ['conv:solairethermique', 'fleche:thermique']); } },
      { tache: 'Produis de l\'{f:electrique} grâce à la {o:chaleur de la Terre}.',
        sources: ['terre', 'soleil', 'vent', 'charbon'], convs: ['geothermie', 'eolienne', 'photovoltaique', 'radiateur'],
        verifier: function (p) { return relie(p, 'source:terre', ['fleche:electrique']); } },
      { tache: 'Produis de l\'{f:electrique} grâce aux marées, que provoque la {o:Lune}.',
        sources: ['lune', 'soleil', 'charbon'], convs: ['hydrolienne', 'photovoltaique', 'lampe', 'radiateur'],
        verifier: function (p) { return relie(p, 'source:lune', ['fleche:electrique']); } },
      { tache: 'Chauffe la maison avec une {o:chaudière} au {o:gaz naturel}.',
        sources: ['gaz', 'vent', 'soleil', 'uranium'], convs: ['chaudiere', 'eolienne', 'photovoltaique', 'lampe'],
        verifier: function (p) { return relie(p, 'source:gaz', ['conv:chaudiere', 'fleche:thermique']); } },
      { tache: 'Un {o:bœuf} tire une charrue : construis sa chaîne, depuis sa source.',
        sources: ['aliments', 'vent', 'charbon', 'soleil'], convs: ['boeuf', 'voiture', 'eolienne', 'plante'],
        verifier: function (p) { return relie(p, 'source:aliments', ['conv:boeuf', 'fleche:mecanique']); } },
      { tache: 'Allume un {o:briquet} : il brûle du {o:gaz naturel}.',
        sources: ['gaz', 'soleil', 'vent', 'uranium'], convs: ['briquet', 'lampe', 'radiateur', 'photovoltaique'],
        verifier: function (p) { return relie(p, 'source:gaz', ['conv:briquet', ['fleche:thermique', 'fleche:lumineuse']]); } },
      { tache: 'Construis la chaîne de la {o:pile} : l\'énergie qu\'elle {c:consomme} et celle qu\'elle {p:produit}.',
        sources: [], convs: ['pile', 'lampe', 'photovoltaique', 'radiateur'],
        verifier: function (p) { return A.has(p, ['fleche:chimique', 'conv:pile', 'fleche:electrique']); } },
      { tache: 'Construis la chaîne du {o:ventilateur} : l\'énergie qu\'il {c:consomme} et l\'énergie utile qu\'il {p:produit}.',
        sources: [], convs: ['ventilateur', 'eolienne', 'radiateur', 'pile'],
        verifier: function (p) { return A.has(p, ['fleche:electrique', 'conv:ventilateur', 'fleche:mecanique']); } },
      { tache: 'Construis la chaîne de la {o:lampe} : l\'énergie qu\'elle {c:consomme} et l\'énergie utile qu\'elle {p:produit}.',
        sources: [], convs: ['lampe', 'bougie', 'photovoltaique', 'radiateur'],
        verifier: function (p) { return A.has(p, ['fleche:electrique', 'conv:lampe', 'fleche:lumineuse']); } }
    ],
    // ★★ Niveau 2 : deux convertisseurs à la suite, ou une fourche
    [
      { tache: 'Allume une {o:lampe} grâce au {o:Soleil}.',
        sources: ['soleil', 'vent', 'charbon'], convs: ['photovoltaique', 'solairethermique', 'plante', 'lampe', 'radiateur', 'pile'],
        verifier: function (p) { return relie(p, 'source:soleil', ['conv:lampe', 'fleche:lumineuse']); } },
      { tache: 'Fais tourner un {o:ventilateur} grâce au {o:vent}.',
        sources: ['vent', 'soleil', 'eau'], convs: ['eolienne', 'photovoltaique', 'ventilateur', 'lampe', 'moteurelec', 'pile'],
        verifier: function (p) { return relie(p, 'source:vent', ['conv:ventilateur', 'fleche:mecanique']); } },
      { tache: 'Chauffe la maison avec un {o:radiateur} grâce au {o:vent}.',
        sources: ['vent', 'soleil', 'charbon'], convs: ['eolienne', 'radiateur', 'solairethermique', 'photovoltaique', 'lampe', 'frigo'],
        verifier: function (p) { return relie(p, 'source:vent', ['conv:radiateur', 'fleche:thermique']); } },
      { tache: 'Sèche tes cheveux grâce à l\'{o:eau} d\'un barrage.',
        sources: ['eau', 'soleil', 'petrole'], convs: ['barrage', 'photovoltaique', 'sechecheveux', 'radiateur', 'ventilateur', 'voiture'],
        verifier: function (p) { return relie(p, 'source:eau', ['conv:sechecheveux', 'fleche:thermique']); } },
      { tache: 'Construis la chaîne du {o:feu de camp} depuis sa source, avec ses {p:deux énergies produites}.',
        sources: ['bois', 'soleil', 'uranium', 'vent'], convs: ['feudecamp', 'radiateur', 'lampe', 'plante'],
        verifier: function (p) {
          return relie(p, 'source:bois', ['conv:feudecamp', 'fleche:thermique']) && relie(p, 'source:bois', ['conv:feudecamp', 'fleche:lumineuse']);
        } },
      { tache: 'Construis la chaîne du {o:moteur thermique} depuis sa source, avec ses {p:deux énergies produites}.',
        sources: ['petrole', 'uranium', 'vent', 'soleil'], convs: ['voiture', 'moteurelec', 'eolienne', 'ventilateur'],
        verifier: function (p) {
          return relie(p, 'source:petrole', ['conv:voiture', 'fleche:mecanique']) && relie(p, 'source:petrole', ['conv:voiture', 'fleche:thermique']);
        } },
      { tache: 'Fais tourner un {o:ventilateur} avec une {o:pile}.',
        sources: [], convs: ['pile', 'ventilateur', 'photovoltaique', 'eolienne', 'lampe', 'radiateur'],
        verifier: function (p) { return A.has(p, ['fleche:chimique', 'conv:pile', 'fleche:electrique', 'conv:ventilateur', 'fleche:mecanique']); } },
      { tache: 'Regarde la {o:télévision} grâce au {o:Soleil}.',
        sources: ['soleil', 'vent', 'petrole'], convs: ['photovoltaique', 'solairethermique', 'television', 'plante', 'radiateur', 'voiture'],
        verifier: function (p) { return relie(p, 'source:soleil', ['conv:television', 'fleche:lumineuse']); } },
      { tache: 'Fais griller du pain grâce aux marées, que provoque la {o:Lune}.',
        sources: ['lune', 'soleil', 'charbon'], convs: ['hydrolienne', 'photovoltaique', 'grillepain', 'radiateur', 'lampe', 'chaudiere'],
        verifier: function (p) { return relie(p, 'source:lune', ['conv:grillepain', 'fleche:thermique']); } },
      { tache: 'Construis la chaîne de la {o:lampe} : l\'énergie qu\'elle {c:consomme} et ses {p:deux énergies produites}.',
        sources: [], convs: ['lampe', 'bougie', 'radiateur', 'photovoltaique'],
        verifier: function (p) {
          return A.has(p, ['fleche:electrique', 'conv:lampe', 'fleche:lumineuse']) && A.has(p, ['fleche:electrique', 'conv:lampe', 'fleche:thermique']);
        } },
      { tache: 'Construis la chaîne de l\'{o:être humain} depuis sa source, avec ses {p:deux énergies produites}.',
        sources: ['aliments', 'soleil', 'petrole', 'vent'], convs: ['humain', 'voiture', 'plante', 'ventilateur'],
        verifier: function (p) {
          return relie(p, 'source:aliments', ['conv:humain', 'fleche:mecanique']) && relie(p, 'source:aliments', ['conv:humain', 'fleche:thermique']);
        } },
      { tache: 'Fais tourner un {o:moteur électrique} grâce à l\'{o:eau} d\'un barrage.',
        sources: ['eau', 'soleil', 'petrole'], convs: ['barrage', 'photovoltaique', 'moteurelec', 'voiture', 'radiateur', 'lampe'],
        verifier: function (p) { return relie(p, 'source:eau', ['conv:moteurelec', 'fleche:mecanique']); } },
      { tache: 'Allume une {o:lampe} en pédalant sur une {o:dynamo de vélo} : commence par l\'énergie que tes jambes fournissent.',
        sources: [], convs: ['dynamo', 'lampe', 'pile', 'photovoltaique', 'radiateur', 'humain'],
        verifier: function (p) { return A.has(p, ['fleche:mecanique', 'conv:dynamo', 'fleche:electrique', 'conv:lampe', 'fleche:lumineuse']); } },
      { tache: 'Fais fonctionner un {o:réfrigérateur} grâce à la {o:chaleur de la Terre}.',
        sources: ['terre', 'soleil', 'vent'], convs: ['geothermie', 'frigo', 'photovoltaique', 'eolienne', 'radiateur', 'solairethermique'],
        verifier: function (p) { return relie(p, 'source:terre', ['conv:frigo', 'fleche:thermique']); } },
      { tache: 'Construis la chaîne de la {o:gazinière} depuis sa source, avec ses {p:deux énergies produites}.',
        sources: ['gaz', 'uranium', 'vent', 'soleil'], convs: ['gaziniere', 'radiateur', 'lampe', 'solairethermique'],
        verifier: function (p) {
          return relie(p, 'source:gaz', ['conv:gaziniere', 'fleche:thermique']) && relie(p, 'source:gaz', ['conv:gaziniere', 'fleche:lumineuse']);
        } }
    ],
    // ★★★ Niveau 3 : longues chaînes et contraintes cumulées
    [
      { tache: 'Fais tourner un {o:moteur électrique} grâce à une source {s:renouvelable}, en passant par une {o:batterie}.',
        sources: ['soleil', 'vent', 'petrole', 'charbon', 'uranium'], convs: ['photovoltaique', 'eolienne', 'chargeur', 'batterie', 'pile', 'moteurelec', 'voiture'],
        verifier: function (p) {
          return A.relie(p, RENOUV, ['conv:moteurelec', 'fleche:mecanique']).some(function (c) { return passe(c, 'batterie'); });
        } },
      { tache: 'Recharge une {o:batterie} grâce au {o:Soleil}, puis allume une {o:lampe} avec cette batterie.',
        sources: ['soleil', 'vent', 'charbon'], convs: ['photovoltaique', 'solairethermique', 'chargeur', 'batterie', 'pile', 'lampe', 'plante'],
        verifier: function (p) {
          return A.relie(p, 'source:soleil', ['conv:lampe', 'fleche:lumineuse']).some(function (c) { return passe(c, 'batterie'); });
        } },
      { tache: 'Allume la {o:lampe} de ton vélo en pédalant, grâce à une {o:dynamo} : pars de ce que mange le cycliste.',
        sources: ['aliments', 'petrole', 'vent', 'soleil'], convs: ['humain', 'dynamo', 'lampe', 'voiture', 'eolienne', 'radiateur'],
        verifier: function (p) {
          return A.relie(p, 'source:aliments', ['conv:lampe', 'fleche:lumineuse']).some(function (c) { return passe(c, 'humain') && passe(c, 'dynamo'); });
        } },
      { tache: 'Produis de l\'{f:electrique} à partir du {o:charbon}, comme dans une centrale : {o:chaudière}, {o:turbine}, {o:alternateur}.',
        sources: ['charbon', 'vent', 'soleil', 'uranium'], convs: ['chaudiere', 'reacteur', 'turbine', 'alternateur', 'eolienne', 'radiateur'],
        verifier: function (p) {
          return A.has(p, ['source:charbon', 'fleche:chimique', 'conv:chaudiere', 'fleche:thermique', 'conv:turbine', 'fleche:mecanique', 'conv:alternateur', 'fleche:electrique'], true);
        } },
      { tache: 'Fais tourner un {o:ventilateur} à partir de l\'{o:uranium}.',
        sources: ['uranium', 'charbon', 'vent', 'soleil'], convs: ['reacteur', 'chaudiere', 'turbine', 'alternateur', 'ventilateur', 'lampe', 'photovoltaique'],
        verifier: function (p) { return relie(p, 'source:uranium', ['conv:ventilateur', 'fleche:mecanique']); } },
      { tache: 'Chauffe la maison de deux façons : une chaîne qui part d\'une source {s:renouvelable}, une autre d\'une source {n:non} {s:renouvelable}.',
        sources: ['soleil', 'vent', 'charbon', 'gaz', 'uranium'], convs: ['solairethermique', 'photovoltaique', 'eolienne', 'radiateur', 'chaudiere', 'lampe', 'plante'],
        verifier: function (p) {
          return A.relie(p, RENOUV, [CHAUFFAGE, 'fleche:thermique']).length > 0 && A.relie(p, NON_RENOUV, [CHAUFFAGE, 'fleche:thermique']).length > 0;
        } },
      { tache: 'Fais rouler une voiture électrique grâce au {o:vent} : son {o:moteur électrique} est alimenté par une {o:batterie}.',
        sources: ['vent', 'petrole', 'soleil'], convs: ['eolienne', 'chargeur', 'batterie', 'pile', 'moteurelec', 'voiture', 'photovoltaique'],
        verifier: function (p) {
          return A.relie(p, 'source:vent', ['conv:moteurelec', 'fleche:mecanique']).some(function (c) { return passe(c, 'batterie'); });
        } },
      { tache: 'Allume une {o:lampe} à partir du {o:pétrole}, comme dans une centrale : {o:chaudière}, {o:turbine}, {o:alternateur}.',
        sources: ['petrole', 'vent', 'soleil', 'uranium'], convs: ['chaudiere', 'reacteur', 'turbine', 'alternateur', 'lampe', 'eolienne', 'pile'],
        verifier: function (p) {
          return A.has(p, ['source:petrole', 'fleche:chimique', 'conv:chaudiere', 'fleche:thermique', 'conv:turbine', 'fleche:mecanique', 'conv:alternateur', 'fleche:electrique', 'conv:lampe', 'fleche:lumineuse'], true);
        } },
      { tache: 'Allume trois {o:lampes} à partir de trois sources différentes.',
        sources: ['soleil', 'vent', 'eau', 'charbon', 'uranium'], convs: ['photovoltaique', 'eolienne', 'barrage', 'chaudiere', 'reacteur', 'turbine', 'alternateur', 'lampe', 'radiateur'],
        verifier: function (p) {
          var vues = {};
          A.relie(p, 'source:*', ['conv:lampe', 'fleche:lumineuse']).forEach(function (c) { vues[c[0].ref] = 1; });
          return Object.keys(vues).length >= 3;
        } },
      { tache: 'Fais tourner deux {o:ventilateurs} : l\'un grâce au {o:Soleil}, l\'autre grâce au {o:vent}.',
        sources: ['soleil', 'vent', 'charbon', 'eau'], convs: ['photovoltaique', 'eolienne', 'ventilateur', 'solairethermique', 'lampe', 'radiateur', 'pile'],
        verifier: function (p) {
          return relie(p, 'source:soleil', ['conv:ventilateur', 'fleche:mecanique']) && relie(p, 'source:vent', ['conv:ventilateur', 'fleche:mecanique']);
        } },
      { tache: 'Fais tourner un {o:ventilateur} grâce à la {o:chaleur de la Terre}, en passant par une {o:batterie}.',
        sources: ['terre', 'soleil', 'charbon'], convs: ['geothermie', 'chargeur', 'batterie', 'pile', 'ventilateur', 'radiateur', 'eolienne'],
        verifier: function (p) {
          return A.relie(p, 'source:terre', ['conv:ventilateur', 'fleche:mecanique']).some(function (c) { return passe(c, 'batterie'); });
        } },
      { tache: 'Le {o:Soleil} fait pousser une {o:plante}, son bois brûle dans un {o:feu de camp} : construis la chaîne jusqu\'à la chaleur du feu.',
        sources: ['soleil', 'charbon', 'vent'], convs: ['plante', 'feudecamp', 'photovoltaique', 'radiateur', 'bougie', 'lampe'],
        verifier: function (p) { return relie(p, 'source:soleil', ['conv:plante', 'fleche:chimique', 'conv:feudecamp', 'fleche:thermique']); } },
      { tache: 'Le {o:Soleil} fait pousser une {o:plante}, le cycliste la mange et pédale : il allume la {o:lampe} de son vélo avec une {o:dynamo}.',
        sources: ['soleil', 'aliments', 'vent'], convs: ['plante', 'humain', 'dynamo', 'lampe', 'photovoltaique', 'eolienne', 'pile'],
        verifier: function (p) {
          return A.relie(p, 'source:soleil', ['conv:lampe', 'fleche:lumineuse']).some(function (c) { return passe(c, 'plante') && passe(c, 'humain') && passe(c, 'dynamo'); });
        } },
      { tache: 'Fais tourner un {o:ventilateur} à partir d\'une source {n:non} {s:renouvelable}, et un autre à partir d\'une source {s:renouvelable}.',
        sources: ['charbon', 'uranium', 'vent', 'soleil'], convs: ['chaudiere', 'reacteur', 'turbine', 'alternateur', 'eolienne', 'photovoltaique', 'ventilateur', 'radiateur'],
        verifier: function (p) {
          return relie(p, NON_RENOUV, ['conv:ventilateur', 'fleche:mecanique']) && relie(p, RENOUV, ['conv:ventilateur', 'fleche:mecanique']);
        } },
      { tache: 'Regarde la {o:télévision} grâce à l\'{o:eau} d\'un barrage, en passant par une {o:batterie}.',
        sources: ['eau', 'soleil', 'petrole'], convs: ['barrage', 'chargeur', 'batterie', 'pile', 'television', 'photovoltaique', 'radiateur'],
        verifier: function (p) {
          return A.relie(p, 'source:eau', ['conv:television', 'fleche:lumineuse']).some(function (c) { return passe(c, 'batterie'); });
        } }
    ]
  ];
  CHAINES.forEach(function (niv) { niv.forEach(function (c) { c.formes = TOUTES; }); });

  window.CHALLENGE_DATA = { PENALITE: PENALITE, QUESTIONS: QUESTIONS, CHAINES: CHAINES };
})();
