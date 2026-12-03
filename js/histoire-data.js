// ===== Mode histoire : les époques et leurs tableaux =====
// Chaque tableau est un petit jeu. Le moteur (js/histoire.js) appelle :
//   depart(S)          remet la journée (ou l'essai) à zéro ; S.p garde ce qui est acquis dans le tableau
//   debut(S, E)        au lancement, après « C'est parti » ; reprise(S, E) : après un échec
//   vue(S)             ce qu'il faut afficher : décor, jauges, objets, effets, objectif, choix
//   actions(S)         les boutons proposés ; faire(S, id, E) : applique une action
// debut, reprise et faire peuvent renvoyer des étapes : fonction (S, E) ou nombre (pause en ms).
// Une fonction-étape peut renvoyer une pause ou une promesse (E.clic, E.revele, E.decouvre).
// faire renvoie null quand rien n'a changé (simple remarque du personnage).
// Les jauges n'ont pas de chiffres : le cours de 5e (Chap C.1) n'utilise pas le joule.
(function () {
  'use strict';

  var A = window.Activites;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fatigue(r) { return clamp((.35 - r) / .35, 0, 1); }
  function fl(f) { return A.fleche(f); }
  function km(v) { return (Math.round(v * 10) / 10).toLocaleString('fr-FR'); }
  function o(t) { return '<span class="hs-ono">' + t + '</span>'; }   // onomatopée dans une pensée
  // Petite étiquette de forme d'énergie (aide des chaînes)
  function fc(f) { var x = window.CHAINE_DATA.FORMES[f]; return '<span class="hs-fchip" style="background:' + x.fill + ';border-color:' + x.stroke + ';color:' + x.ink + '">' + x.nom + '</span>'; }
  // Baies : on les cherche (1 h, un peu d'effort, elles s'ajoutent au tas) puis on les mange (sans perdre de temps)
  var BAIE = .4, CUEILLIR = .05;
  // Les actions sont toutes présentes dès le début. colonne 'action' (fond blanc : chercher, ramasser…)
  // ou 'conso' (fond de couleur : manger, ajouter une bûche…, avec un compteur de la ressource utilisée).
  // possible : faisable maintenant ; sinon « off » dit pourquoi. Tant qu'elle n'a jamais été possible, elle porte un cadenas.
  // apercu : ce que l'action changerait (jauges, flèches du corps).
  var CORPS = { cueillir: { mecanique: .25, thermique: .15 }, bois: { mecanique: .6, thermique: .35 }, feu: { mecanique: .5, thermique: .3 },
    buche: { mecanique: .15, thermique: .1 }, dormir: { mecanique: 0, thermique: .12 }, manger: { mecanique: 0, thermique: .05 } };
  function actionsJour(S, jauges) {
    var jour = S.h < NUIT;
    return [
      { id: 'chercher', col: 'action', label: 'Chercher des baies', icon: 'baies', temps: '1 h', possible: jour, off: 'Il fait nuit',
        apercu: jauges ? { reserve: -CUEILLIR, corps: CORPS.cueillir } : null },
      { id: 'bois', col: 'action', label: 'Ramasser du bois', icon: 'bois', temps: '1 h', possible: jour, off: 'Il fait nuit',
        apercu: jauges ? { reserve: -.2, corps: CORPS.bois } : null }
    ];
  }
  function actionManger(S, jauges) {
    return { id: 'manger', col: 'conso', teinte: 'baies', label: 'Manger des baies', icon: 'baies', temps: 'sans perdre de temps', compte: S.baies,
      possible: S.baies > 0, off: 'Il faut des baies', apercu: jauges ? { reserve: Math.min(BAIE, 1 - S.reserve), corps: CORPS.manger } : null };
  }

  var FORCES = { texte: o('Pfff…') + ' Je n\'ai plus de forces… J\'aurais dû manger.', conseil: 'Chaque effort vide ta réserve d\'énergie : mange pour la remplir.' };
  var NUIT = 20, AUBE = 30;

  /* =============================================================== 1. LA NUIT ===
     Pas encore de jauges : on ressent (fatigue, froid, noir). Le ciel sert d'horloge.
     Il faut du bois (2 bûches par voyage) et un feu allumé en frottant deux bâtons
     (proposé à partir de 18 h). Le feu brûle 0,33 bûche par heure jusqu'à l'aube :
     4 bûches suffisent, 2 ne suffisent pas. */
  function brulerT1(S, n) {
    for (var i = 0; i < n; i++) {
      S.h += 1;
      if (S.feu) { S.bois = Math.max(0, S.bois - .33); if (S.bois <= .001) { S.bois = 0; S.feu = false; S.eteint = true; } }
    }
  }
  var RESSENTI = '<p><b>Ce que tu as ressenti porte un nom :</b></p><ul class="formes-list">' +
    '<li>' + fl('chimique') + ' la faim, la fatigue… et les forces que donnent les aliments</li>' +
    '<li>' + fl('thermique') + ' le froid, et la chaleur du feu</li>' +
    '<li>' + fl('lumineuse') + ' le noir, et la lumière du feu</li>' +
    '<li>' + fl('mecanique') + ' marcher, ramasser, frotter : le mouvement</li></ul>';

  function apresT1(S, E) {
    if (S.h >= NUIT) {
      if (!S.feu) return [
        function () { E.dit(o('Brrr…') + ' Il fait nuit noire… et si froid.'); return 1500; },
        function () { E.echec({ texte: o('Brrr…') + ' Le froid me transperce et je ne vois plus rien… Sans feu, je ne passerai pas la nuit.', conseil: 'Allume un feu avant la nuit… et garde assez de bois pour le nourrir.' }); return 0; }
      ];
      E.dit('La nuit tombe. ' + o('Ouf,') + ' le feu me réchauffe et m\'éclaire.');
      return;
    }
    if (S.h >= 18 && !S.p.batons) return [function () {
      S.p.batons = true;
      return E.revele({ id: 'batons', icon: 'batons', nom: 'Deux bâtons secs', texte: 'Le soleil baisse… ' + o('brrr') + ', il commence à faire froid. Et si je frottais très vite ces deux bâtons l\'un contre l\'autre ?' });
    }];
  }

  var T_NUIT = {
    id: 'nuit', nom: 'La nuit', decor: 'campement',
    texte: '<p>Je suis seul, à la lisière de la forêt. Le Soleil me chauffe et m\'éclaire… mais ce soir, il va disparaître.</p><p>Je dois tenir jusqu\'au matin.</p>',
    but: 'Survivre jusqu\'à l\'aube',
    // Pas de jauge ici : on ne meurt pas d'épuisement (la fatigue se voit seulement) ; il faut avoir mangé au moins une fois.
    depart: function (S) { S.h = 13; S.reserve = .6; S.bois = 0; S.baies = 0; S.mange = false; S.feu = false; S.eteint = false; },
    debut: function (S, E) { E.dit(o('Ahhh…') + ' Le Soleil me chauffe et m\'éclaire. Profitons du jour.'); },
    vue: function (S) {
      var froid = S.feu ? 0 : clamp((S.h - 17.5) / 2.5, 0, 1), cpt = S.h < NUIT ? [['Nuit dans', (NUIT - S.h) + ' h']] : [['Aube dans', Math.max(0, AUBE - S.h) + ' h']];
      cpt.push(['Manger au moins une fois', S.mange ? '✓' : '0 / 1']);
      return {
        scene: { h: S.h, feu: S.feu ? clamp(S.bois / 2, .35, 1) : 0, bois: S.bois, baies: S.baies },
        but: { texte: 'Survivre jusqu\'à l\'aube', cpt: cpt },
        objets: !S.feu && S.p.batons ? [{ id: 'batons', nom: 'Deux bâtons secs', icon: 'batons', tenu: true }] : [],
        fx: { froid: froid, fatigue: fatigue(S.reserve), noir: S.feu ? 0 : clamp((S.h - 19) / 1.5, 0, .55) }
      };
    },
    actions: function (S) {
      var nuit = S.h >= NUIT;
      return actionsJour(S, false).concat([
        actionManger(S, false),
        { id: 'frotter', col: 'conso', teinte: 'feu', label: 'Faire un feu', temps: 'en frottant les bâtons · 1 h', icon: 'batons', compte: Math.ceil(S.bois - .01),
          possible: !!S.p.batons && S.h >= 18 && !nuit && !S.feu && S.bois >= 1, off: S.feu ? 'Le feu brûle' : !S.p.batons || S.h < 18 ? 'Quand le froid arrive' : S.bois < 1 ? 'Il faut du bois' : 'Trop tard' },
        { id: 'dormir', col: 'conso', teinte: 'nuit', label: 'Dormir près du feu', icon: 'lune', possible: nuit && S.feu, off: 'La nuit, près du feu' }
      ]);
    },
    faire: function (S, id, E) {
      if (id === 'frotter' && S.bois < 1) { E.dit(o('Hmm…') + ' Frotter, d\'accord… mais il me faudrait aussi du bois à faire brûler.'); return null; }
      if (id === 'dormir' && !(S.h >= NUIT && S.feu)) return null;
      if (id === 'dormir' && !S.mange) return [function () {
        E.echec({ texte: o('Grrr… mon ventre !') + ' Je n\'ai rien mangé de la journée… Je n\'aurai jamais la force de tenir toute la nuit.', conseil: 'Pense à manger au moins une fois pendant la journée.' }); return 0;
      }];
      if (id === 'dormir') {
        E.dit(o('Zzz…') + ' Je m\'allonge près du feu.');
        var nuit = [];
        for (var i = 0; i < 5; i++) nuit.push(function () {
          brulerT1(S, 2);
          if (S.eteint) { E.echec({ texte: o('Brrr !') + ' Le feu s\'est éteint au milieu de la nuit… Il me fallait plus de bois.', conseil: 'Ramasse plus de bois avant la nuit : le feu en consomme jusqu\'au matin.' }); return 1200; }
          if (S.h >= AUBE) {
            E.dit(o('Ouf !') + ' Le Soleil se lève !');
            E.gagne({ titre: 'Tu as survécu à ta première nuit !', texte: '<p>Le Soleil se lève. Le feu t\'a gardé au chaud et dans la lumière jusqu\'au matin.</p>', apres: RESSENTI });
            return 900;
          }
          return 1100;
        });
        return nuit;
      }
      if (id === 'manger') {
        if (S.baies < 1) return null;
        S.baies -= 1; S.mange = true; S.reserve = Math.min(1, S.reserve + BAIE);
        E.dit(o('Miam !') + ' Ces baies me redonnent des forces.');
        return;
      }
      if (id === 'chercher') { S.reserve -= CUEILLIR; S.baies += 1; S.mvt = 'marche'; }
      if (id === 'bois') { S.reserve -= .2; S.bois += 2; S.mvt = 'marche'; }
      if (id === 'frotter') S.reserve -= .3;
      S.reserve = Math.max(.05, S.reserve);   // pas de jauge dans ce tableau : on s'épuise, mais on ne s'effondre pas
      brulerT1(S, 1);
      if (id === 'frotter') { S.feu = true; E.dit(o('Frrrt, frrrt…') + ' Ça chauffe… ça fume… le feu prend ! En frottant, j\'ai fait chauffer le bois.'); }
      else if (fatigue(S.reserve) > 0) E.dit(o('Pfff…') + ' Je me sens faible… J\'ai faim.');
      else if (id === 'chercher') E.dit(o('Hop !') + ' Des baies. Je les garde pour quand j\'aurai faim.');
      else E.dit(o('Crac !') + (S.bois >= 4 ? ' Un bon tas de bois.' : ' Du bois sec… Ça pourra servir.'));
      return apresT1(S, E);
    },
    chaine: {
      titre: 'La chaîne du frottement',
      consigne: '<p>Les baies t\'ont donné la force de frotter les bâtons, et le frottement a fait naître la chaleur qui a allumé le feu.</p>',
      tache: 'Construis la chaîne : des aliments jusqu\'à l\'énergie produite par les bâtons frottés.',
      aide: '<p><b>Ce qui est attendu :</b> une chaîne qui part des aliments et va jusqu\'à l\'énergie produite par les bâtons frottés. Elle contient <b>deux convertisseurs</b> à la suite.</p><ul>' +
        '<li><b>La source</b> (dans un encadré) : les <b>aliments</b>. Ils apportent de l\'' + fc('chimique') + '.</li>' +
        '<li><b>1er convertisseur</b> (dans un ovale) : l\'<b>être humain</b>. Il consomme l\'' + fc('chimique') + ' et produit de l\'' + fc('mecanique') + ' : le mouvement des bras qui frottent.</li>' +
        '<li><b>2e convertisseur</b> : les <b>bâtons frottés</b>. Ils consomment l\'' + fc('mecanique') + ' et produisent de l\'' + fc('thermique') + ' : la chaleur qui allume le feu.</li></ul>' +
        '<p>Relie les pièces dans l\'ordre : source → flèche → convertisseur → flèche → convertisseur → flèche.</p>',
      sources: ['aliments', 'bois', 'soleil'], convs: ['humain', 'batons', 'feudecamp'],
      verifier: function (p) { return A.relie(p, 'source:aliments', ['conv:batons', 'fleche:thermique']).length > 0; },
      bravo: 'Bravo ! Les aliments donnent de l\'énergie chimique à ton corps, qui la convertit en mouvement ; le frottement convertit ce mouvement en chaleur.',
      mini: [['source', 'aliments'], ['fleche', 'chimique'], ['conv', 'humain'], ['fleche', 'mecanique'], ['conv', 'batons'], ['fleche', 'thermique']]
    }
  };

  /* ================================================================ 2. LE FEU ===
     Les jauges apparaissent : réserve du corps, chaleur du corps, réserve du feu.
     Jour : 2 bûches par voyage (−0,2 de réserve), baies (+0,35). Nuit de 10 h : le feu
     brûle 0,75 bûche par heure (8 bûches suffisent, 6 non) et n'en contient que 3 à la fois. */
  var BRULE = .75;   // bûches brûlées par heure : 7,5 pour la nuit, 8 laissent un peu de marge
  function heureT2(S, E) {
    if (S.reveil || S.h >= AUBE) return 0;
    S.h += 1; S.reserve = Math.max(0, S.reserve - .01);
    var mort = false;
    if (S.feu > 0) {
      S.feu = Math.max(0, S.feu - BRULE); S.chaleur = 0;
      if (S.feu <= .001) { S.feu = 0; mort = true; }
    } else S.chaleur -= .5;
    if (S.h >= AUBE) {
      E.dit('L\'aube ! Le feu a tenu.');
      E.gagne({ titre: 'Le feu a tenu toute la nuit !', texte: '<p>Bûche après bûche, tu as gardé la réserve du feu assez pleine pour qu\'il ne s\'éteigne pas.</p><p>Le feu consomme l\'<b>énergie chimique</b> du bois et produit de la <b>chaleur</b> et de la <b>lumière</b>.</p>' });
      return 900;
    }
    if (mort) {
      S.allume = false; S.chaleur = -.5; S.reveil = true;
      if (S.tas < 1) { E.echec({ texte: o('Brrr…') + ' Le feu est mort et je n\'ai plus de bois… La nuit est encore longue.', conseil: 'Il faut environ 8 bûches pour tenir toute la nuit.' }); return 1200; }
      E.dit(o('Brrr !') + ' Le feu s\'est éteint pendant mon sommeil… J\'ai froid ! Vite, le rallumer.');
    }
    if (S.chaleur <= -.999) { S.chaleur = -1; E.echec({ texte: o('Brrr…') + ' Sans feu, le froid m\'a envahi…', conseil: 'Garde le feu allumé : regarde sa réserve avant de dormir.' }); return 1200; }
    return 0;
  }
  function jourT2(S, E) {
    S.h += 1;
    if (S.h >= NUIT) {
      if (S.tas < 1) return [function () { E.echec({ texte: o('Oh non…') + ' La nuit tombe et je n\'ai pas de bois…', conseil: 'Ramasse du bois pendant la journée : il en faut environ 8 bûches.' }); return 600; }];
      S.chaleur = -.2;
      E.dit(o('Brrr…') + ' La nuit tombe et le froid arrive. Vite, allumons le feu !');
      return;
    }
    if (fatigue(S.reserve) > 0) E.dit(o('Pfff…') + ' Je faiblis… Ma réserve d\'énergie est presque vide : il faut manger.');
  }

  var T_FEU = {
    id: 'feu', nom: 'Le feu', decor: 'campement',
    texte: '<p>Au réveil, le feu est mort et le tas de bois a disparu : le feu l\'a « mangé ».</p><p>Le vent se lève. La nuit prochaine sera longue et froide…</p>',
    but: 'Garder le feu allumé jusqu\'à l\'aube',
    depart: function (S) { S.h = 13; S.reserve = .45; S.chaleur = 0; S.tas = 0; S.baies = 0; S.feu = 0; S.allume = false; S.reveil = false; S.corps = null; },
    debut: function (S, E) {
      if (S.p.jauges) return;
      return [
        function () { S.p.montre = { reserve: true }; return E.decouvre('reserve', 'la réserve d\'énergie du corps', 'Quand j\'ai faim, je me sens vide… Mes forces sont comme une réserve : elle se vide quand j\'agis, elle se remplit quand je mange.'); },
        function () { S.p.montre.chaleur = true; return E.decouvre('chaleur', 'la chaleur du corps', 'Et ma chaleur ? Elle doit rester au milieu : ni trop froid, ni trop chaud.'); },
        function () { S.p.montre.feu = true; return E.decouvre('objet:feu', 'la réserve du feu', 'Le feu aussi a une réserve : le bois. Quand elle est vide, il s\'éteint.'); },
        function () { S.p.jauges = true; E.dit('Il faudra assez de bois pour tenir toute la nuit.'); }
      ];
    },
    vue: function (S) {
      var m = S.p.montre || {}, nuit = S.h >= NUIT;
      var cpt = nuit ? [['Aube dans', (AUBE - S.h) + ' h'], ['Bûches en réserve', S.tas]] : [['Bûches', S.tas + ' / 8'], ['Nuit dans', (NUIT - S.h) + ' h']];
      if (S.baies) cpt.push(['Baies', S.baies]);
      return {
        scene: { h: S.h, feu: S.feu > 0 ? clamp(S.feu / 2, .35, 1) : 0, bois: S.tas, baies: S.baies },
        hud: { reserve: m.reserve ? S.reserve : null, chaleur: m.chaleur ? S.chaleur : null, corps: m.reserve ? S.corps : null },
        but: { texte: 'Garder le feu allumé jusqu\'à l\'aube', cpt: cpt },
        // Le feu n'est pas tenu : sa jauge et ses flèches se posent sur le grand feu de camp du décor
        objets: m.feu ? [{ id: 'feu', nom: S.feu > 0 ? 'Le feu' : 'Le feu (éteint)', icon: 'feudecamp', scene: 'feu', reserve: S.feu / 3, eteint: !(S.feu > 0),
          fl: S.feu > 0 ? [{ f: 'thermique', w: .8 }, { f: 'lumineuse', w: .3 }] : [] }] : [],
        fx: { froid: clamp(-S.chaleur, 0, 1), fatigue: fatigue(S.reserve), noir: nuit && !(S.feu > 0) ? .4 : 0 }
      };
    },
    actions: function (S) {
      var nuit = S.h >= NUIT, flFeu = [{ f: 'thermique', w: .8 }, { f: 'lumineuse', w: .3 }];
      return actionsJour(S, true).concat([
        actionManger(S, true),
        { id: 'allumer', col: 'conso', teinte: 'feu', label: 'Allumer le feu', icon: 'batons', compte: S.tas,
          possible: nuit && !S.allume && S.tas >= 1, off: !nuit ? 'À la tombée de la nuit' : S.allume ? 'Le feu brûle' : 'Il faut du bois',
          apercu: { reserve: -.1, corps: CORPS.feu, objets: { feu: 1 / 3 }, fl: { feu: flFeu } } },
        { id: 'buche', col: 'conso', teinte: 'bois', label: 'Ajouter une bûche', icon: 'bois', compte: S.tas,
          possible: S.allume && S.tas >= 1 && S.feu <= 2.001, off: !S.allume ? 'Le feu est éteint' : S.tas < 1 ? 'Plus de bûches' : 'Le feu est plein',
          apercu: { corps: CORPS.buche, objets: { feu: Math.min(1, 3 - S.feu) / 3 } } },
        { id: 'dormir', col: 'conso', teinte: 'nuit', label: 'Dormir 2 heures', icon: 'lune', temps: '2 h',
          possible: nuit && S.allume, off: 'La nuit, feu allumé',
          apercu: { reserve: -.02, corps: CORPS.dormir, objets: { feu: -Math.min(S.feu, 2 * BRULE) / 3 } } }
      ]);
    },
    faire: function (S, id, E) {
      S.corps = null;
      if (id === 'manger') {
        if (S.baies < 1) return null;
        S.baies -= 1; S.reserve = Math.min(1, S.reserve + BAIE);
        E.dit(o('Miam !') + ' Ces baies remplissent ma réserve d\'énergie.');
        return;
      }
      if (id === 'chercher') {
        S.reserve -= CUEILLIR; S.baies += 1; S.corps = { mecanique: .25, thermique: .15 }; S.mvt = 'marche';
        if (S.reserve <= .001) { S.reserve = 0; E.echec(FORCES); return; }
        E.dit(o('Hop !') + ' Des baies. Je les mangerai quand j\'en aurai besoin.');
        return jourT2(S, E);
      }
      if (id === 'bois') {
        S.reserve -= .2; S.tas += 2; S.corps = { mecanique: .6, thermique: .35 }; S.mvt = 'marche';
        if (S.reserve <= .001) { S.reserve = 0; E.echec(FORCES); return; }
        E.dit(o('Crac !') + (S.tas >= 8 ? ' Huit bûches : de quoi tenir toute la nuit.' : ' Encore du bois… Combien en faudra-t-il ?'));
        return jourT2(S, E);
      }
      if (id === 'allumer') {
        if (S.tas < 1) return null;
        S.reserve -= .1; S.tas -= 1; S.feu = 1; S.allume = true; S.chaleur = 0; S.corps = { mecanique: .5, thermique: .3 };
        if (S.reserve <= .001) { S.reserve = 0; E.echec(FORCES); return; }
        E.dit(o('Frrrt, frrrt…') + ' Le feu prend ! Sa réserve : une seule bûche. Il faudra la remplir.');
        return;
      }
      if (id === 'buche') {
        if (S.tas < 1) return null;
        if (S.feu > 2.001) { E.dit(o('Hmm…') + ' Le feu est déjà bien rempli : une bûche de plus déborderait. Attendons un peu.'); return null; }
        S.tas -= 1; S.feu = Math.min(3, S.feu + 1);
        E.dit(o('Hop !') + ' Une bûche de plus : la réserve du feu remonte.');
        return;
      }
      if (id === 'dormir') {
        S.reveil = false;
        E.dit(o('Zzz…') + ' Je dors un peu près du feu.');
        return [heureT2, 1000, heureT2, 300];
      }
    },
    chaine: {
      titre: 'La chaîne du feu de camp',
      consigne: '<p>Le feu a consommé le bois toute la nuit, et il t\'a donné de la chaleur et de la lumière.</p>',
      tache: 'Construis la chaîne du feu de camp, du bois jusqu\'aux deux énergies produites.',
      aide: '<p><b>Ce qui est attendu :</b> une chaîne qui part du bois et va jusqu\'aux <b>deux</b> énergies produites par le feu de camp.</p><ul>' +
        '<li><b>La source</b> (dans un encadré) : le <b>bois</b>. Il apporte de l\'' + fc('chimique') + '.</li>' +
        '<li><b>Le convertisseur</b> (dans un ovale) : le <b>feu de camp</b>. Il consomme l\'' + fc('chimique') + ' du bois, et il produit de l\'' + fc('thermique') + ' (la chaleur) et de l\'' + fc('lumineuse') + ' (la lumière).</li></ul>' +
        '<p>Le feu produit deux énergies : glisse <b>deux flèches</b> à la sortie du feu de camp, elles forment une fourche.</p>',
      sources: ['bois', 'aliments', 'soleil'], convs: ['feudecamp', 'humain', 'batons'],
      verifier: function (p) {
        return A.has(p, ['source:bois', 'fleche:chimique', 'conv:feudecamp', 'fleche:thermique'], true) && A.has(p, ['source:bois', 'fleche:chimique', 'conv:feudecamp', 'fleche:lumineuse'], true);
      },
      bravo: 'Bravo ! Le feu de camp convertit l\'énergie chimique du bois en énergie thermique et en énergie lumineuse.',
      mini: [['source', 'bois'], ['fleche', 'chimique'], ['conv', 'feudecamp'], ['fourche', [['thermique'], ['lumineuse']]]]
    }
  };

  /* ============================================================ 3. LA GROTTE ===
     5 salles. Torche : 0,45 de réserve par salle en marchant (s'éteint en salle 2),
     0,225 en courant. Corps : 0,1 par salle en marchant, 0,24 en courant (épuisé en salle 4).
     Lampe à graisse : flèches plus petites (mêmes proportions), réserve qui dure :
     0,15 par salle en marchant → on atteint le fond ; en courant, le corps lâche toujours. */
  var SALLES = 5;
  var LUM = {
    torche: { nom: 'Torche', icon: 'torche', marcher: .45, courir: .225, fl: [['thermique', .85], ['lumineuse', .3]], rayon: function (r) { return .35 + .65 * r; } },
    lampe: { nom: 'Lampe à graisse', icon: 'lampegraisse', marcher: .15, courir: .075, fl: [['thermique', .42], ['lumineuse', .15]], grande: true, rayon: function (r) { return .55 + .15 * r; } }
  };
  var CORPS_GROTTE = { marcher: .1, courir: .24 };
  var CORPS_ALLURE = { marcher: { mecanique: .35, thermique: .2 }, courir: { mecanique: .75, thermique: .45 } };
  function apercuGrotte(S, m) { if (!S.lum) return null; return { reserve: -CORPS_GROTTE[m], objets: { lum: -LUM[S.lum][m] }, corps: CORPS_ALLURE[m] }; }
  function eteinteGrotte(S) {
    S.p.morts = (S.p.morts || 0) + 1;
    if (S.p.morts === 1) return { texte: o('Fffft…') + ' La flamme s\'est éteinte… J\'ai dû souffler dessus ?', conseil: 'Essaie encore.' };
    if (!S.p.course) {
      S.p.course = true; S.p.nouvelleCourse = true;
      return { texte: o('Encore ?!') + ' Ce n\'est pas moi… Ma torche n\'a pas assez de réserve de bois pour aller jusqu\'au fond.', conseil: 'Regarde la jauge de la torche : elle se vide bien avant le fond.' };
    }
    return { texte: o('Fffft…') + ' Toujours pareil : ma torche se vide avant le fond…', conseil: S.p.lampe ? 'La torche chauffe beaucoup et éclaire peu : sa réserve fond trop vite.' : 'Et si tu allais plus vite ?' };
  }
  function chuteGrotte(S) {
    if (S.lum === 'torche' && !S.p.lampe) {
      S.p.lampe = true; S.p.nouvelleLampe = true;
      return { texte: o('Hhh… hhh…') + ' Je suis épuisé… Courir me vide trop vite.', conseil: 'En courant, tu es allé plus loin, mais ta réserve d\'énergie s\'est vidée avant le fond.' };
    }
    return { texte: o('Hhh… hhh…') + ' Courir m\'épuise toujours…', conseil: 'Courir vide ta réserve d\'énergie avant le fond : prends ton temps.' };
  }
  var CHOIX_LUM = [{ cle: 'lum', titre: 'Pour éclairer', options: [{ v: 'torche', label: 'La torche', icon: 'torche' }, { v: 'lampe', label: 'La lampe à graisse', icon: 'lampegraisse' }] }];

  var T_GROTTE = {
    id: 'grotte', nom: 'La grotte', decor: 'grotte',
    texte: '<p>Une grotte s\'ouvre dans la falaise. Tout au fond, il y a une grande paroi lisse… parfaite pour peindre.</p><p>Mais là-dedans, il fait noir comme dans un four.</p>',
    but: 'Atteindre le fond de la grotte',
    bouton: 'Revenir à l\'entrée',
    // Après la découverte de la lampe, on choisit avant chaque essai ce qu'on emporte (le survol montre ses flèches)
    depart: function (S) {
      S.p.essai = (S.p.essai || 0) + 1;
      if (!S.p.choixLum) S.p.choixLum = {};
      S.choix = S.p.choixLum;
      S.phase = S.p.lampe ? 'choix' : 'route';
      S.lum = S.p.lampe ? (S.choix.lum || null) : 'torche';
      S.salle = 0; S.reserve = 1; S.chaleur = 0; S.lumRes = 1;
      S.eteint = false; S.peinture = false; S.corps = null; S.survol = null;
    },
    choisir: function (S, cle, v) { if (cle === 'lum') { S.lum = v; S.lumRes = 1; } },
    debut: function (S, E) { E.dit(o('Hou là…') + ' Il fait noir comme dans un four… Heureusement, j\'ai une torche.'); },
    reprise: function (S, E) {
      if (S.p.nouvelleCourse) { S.p.nouvelleCourse = false; E.dit(o('Hmm…') + ' Et si j\'allais plus vite ?'); return; }
      if (S.p.nouvelleLampe) {
        S.p.nouvelleLampe = false;
        S.choix.lum = 'lampe'; S.lum = 'lampe';
        return [
          function () { return E.revele({ id: 'lum', icon: 'lampegraisse', nom: 'La lampe à graisse', texte: 'La graisse de la viande brûle doucement… et il y en a beaucoup.' }); },
          function () { S.p.tags = true; E.dit(o('Mais oui !') + ' Ma torche chauffait surtout… et la chaleur ne m\'aide pas à voir. Ici, la lumière m\'est utile ; la chaleur est perdue.'); }
        ];
      }
      E.dit(S.p.lampe ? 'Que vais-je emporter, cette fois ?' : o('Allez…') + ' On recommence.');
    },
    vue: function (S) {
      var choix = S.phase === 'choix', id = choix && S.survol && S.survol.cle === 'lum' ? S.survol.v : S.lum, L = id ? LUM[id] : null, on = !S.eteint;
      return {
        scene: { salle: S.salle, peinture: S.peinture, fond: S.salle >= SALLES - 1 },
        hud: { reserve: S.reserve, chaleur: S.chaleur, corps: S.corps },
        but: { texte: 'Atteindre le fond de la grotte', cpt: [['Avancée', S.salle + ' / ' + SALLES], ['Essai', S.p.essai]] },
        objets: L ? [{ id: 'lum', nom: L.nom, icon: L.icon, reserve: S.lumRes, grande: L.grande, eteint: !on, tenu: true,
          fl: on ? L.fl.map(function (x) { return { f: x[0], w: x[1], tag: S.p.tags ? (x[0] === 'lumineuse' ? 'utile' : 'perdue') : null }; }) : [] }] : [],
        choix: choix ? CHOIX_LUM : null, choixTitre: 'Que prends-tu avant d\'entrer ?',
        // En peignant, on lève la lampe vers la paroi : la lumière s'élargit
        fx: { fatigue: fatigue(S.reserve), noir: S.peinture ? .8 : .96, lumiere: L && on ? { r: S.peinture ? 1.4 : L.rayon(S.lumRes), objet: 'lum', centre: .6 } : null }
      };
    },
    // Marcher ou courir : un interrupteur (la course a un cadenas tant qu'elle n'est pas découverte), puis « Avancer »
    actions: function (S) {
      var al = S.p.allure || 'marcher';
      return [
        { id: 'allure', col: 'action', bascule: true, valeur: al, options: [
          { v: 'marcher', label: 'Marcher', icon: 'marcher', possible: true, apercu: apercuGrotte(S, 'marcher') },
          { v: 'courir', label: 'Courir', icon: 'courir', possible: !!S.p.course, apercu: apercuGrotte(S, 'courir') }] },
        { id: 'avancer', col: 'action', label: 'Avancer', temps: al === 'courir' ? 'en courant' : 'en marchant', icon: al,
          possible: !!S.lum, off: 'Choisis d\'abord ce que tu emportes', apercu: apercuGrotte(S, al) }
      ];
    },
    basculer: function (S, id, v) { if (id === 'allure') S.p.allure = v; },
    faire: function (S, quoi, E) {
      if (!S.lum) return null;
      var id = S.p.allure || 'marcher';
      S.phase = 'route'; S.survol = null;
      var L = LUM[S.lum], b = CORPS_GROTTE[id], c = L[id];
      S.mvt = id === 'courir' ? 'course' : 'marche';
      S.corps = CORPS_ALLURE[id];
      if (S.reserve - b < .001) {
        S.reserve = 0; S.lumRes = Math.max(0, S.lumRes - c / 2); S.corps = null;
        return [500, function () { E.echec(chuteGrotte(S)); return 0; }];
      }
      if (S.lumRes - c < .001) {
        S.lumRes = 0; S.eteint = true; S.reserve -= b / 2; S.corps = null;
        return [700, function () { E.echec(eteinteGrotte(S)); return 0; }];
      }
      S.reserve -= b; S.lumRes -= c; S.salle += 1;
      if (S.salle >= SALLES) return [
        function () { S.corps = null; E.dit(o('Ça y est !') + ' Le fond ! Une grande paroi lisse… À moi de peindre.'); return 1400; },
        function () { S.peinture = true; return 2600; },
        function () {
          E.gagne({ titre: 'Tu as atteint le fond de la grotte !', texte: '<p>À la lumière de la lampe à graisse, tu as peint la paroi.</p><p>Sa petite flamme éclaire moins fort que la torche, mais sa grande réserve de graisse dure bien plus longtemps.</p>' });
          return 0;
        }
      ];
      if (S.salle === SALLES - 1) E.dit(o('Oh !') + ' Là-bas… on dirait une paroi ! Le fond approche.');
      else if (S.lum === 'torche' && S.lumRes < .3) E.dit(o('Oh oh…') + ' Ma torche faiblit…');
      else if (fatigue(S.reserve) > 0) E.dit(o('Hhh… hhh…') + ' Je suis à bout de souffle…');
      else E.dit(id === 'courir' ? o('Tap tap tap !') + ' Je file dans le noir…' : o('Pas à pas…') + ' Toujours du noir devant moi.');
    },
    chaine: {
      titre: 'La chaîne de la lampe à graisse',
      consigne: '<p>La graisse brûle dans la lampe : la flamme éclaire, et elle chauffe aussi.</p>',
      tache: 'Construis la chaîne de la lampe à graisse : l\'énergie qu\'elle consomme et les deux énergies qu\'elle produit.',
      aide: '<p><b>Ce qui est attendu :</b> la lampe à graisse, avec l\'énergie qu\'elle consomme et les <b>deux</b> énergies qu\'elle produit. Ici, pas besoin de source : la chaîne commence par une flèche.</p><ul>' +
        '<li><b>L\'énergie consommée</b> : la graisse qui brûle apporte de l\'' + fc('chimique') + '. Place cette flèche à l\'entrée de la lampe.</li>' +
        '<li><b>Le convertisseur</b> (dans un ovale) : la <b>lampe à graisse</b>. Elle consomme l\'' + fc('chimique') + ' et produit de l\'' + fc('lumineuse') + ' (utile dans la grotte) et de l\'' + fc('thermique') + ' (perdue).</li></ul>' +
        '<p>La lampe produit deux énergies : glisse <b>deux flèches</b> à sa sortie, elles forment une fourche.</p>',
      sources: ['bois', 'aliments'], convs: ['torche', 'lampegraisse', 'feudecamp'],
      verifier: function (p) {
        return A.has(p, ['fleche:chimique', 'conv:lampegraisse', 'fleche:lumineuse']) && A.has(p, ['fleche:chimique', 'conv:lampegraisse', 'fleche:thermique']);
      },
      bravo: 'Bravo ! La lampe convertit l\'énergie chimique de la graisse en énergie lumineuse (utile dans la grotte) et en énergie thermique (perdue).',
      mini: [['fleche', 'chimique'], ['conv', 'lampegraisse'], ['fourche', [['lumineuse'], ['thermique']]]]
    }
  };

  /* =========================================================== 4. LE VOYAGE ===
     12 km dans le froid. Choix : peaux, nourriture, bois (2 feux), allure (une fois au départ).
     Par heure — marcher : 2 km (1,5 si trop chargé), corps −0,15 (−0,25 sans peaux),
     chaleur −0,4 (−0,75 sans peaux) ; courir : 4 km, corps −0,4 (−0,6 trop chargé), chaleur −0,2 / −0,4.
     Feu : seulement avec du bois ; il remet la chaleur au milieu. Manger (pause) : possible même sans feu, sans réchauffer.
     Petite ration 1 portion (+0,15), grosse réserve 4 portions. Trop chargé : peaux 1,5 + grosse réserve 2 + bois 1 ≥ 3,5.
     Deux solutions : marcher + peaux + bois (2 feux) ; courir + grosse réserve + bois (1 feu). */
  var KM = 12, PORTION = .15;   // une portion de nourriture : petite ration = 1 portion, grosse réserve = 4
  var CHOIX = [
    { cle: 'peaux', titre: 'Les peaux', options: [{ v: true, label: 'Les emporter', icon: 'peaux' }, { v: false, label: 'Les laisser' }] },
    { cle: 'nourriture', titre: 'La nourriture', options: [{ v: 'petite', label: 'Petite ration', icon: 'viande' }, { v: 'grosse', label: 'Grosse réserve', icon: 'sac' }] },
    { cle: 'bois', titre: 'Le bois', options: [{ v: true, label: 'Emporter du bois', icon: 'bois' }, { v: false, label: 'Partir sans bois' }] },
    { cle: 'allure', titre: 'L\'allure', options: [{ v: 'marcher', label: 'Marcher', icon: 'marcher' }, { v: 'courir', label: 'Courir', icon: 'courir' }] }
  ];
  function rythme(S) {
    var c = S.choix;
    if (c.allure === 'courir') return { v: 4, m: S.lourd ? .45 : .25, t: .15, froid: c.peaux ? .2 : .4 };
    return { v: S.lourd ? 1.5 : 2, m: .1, t: c.peaux ? .05 : .15, froid: c.peaux ? .4 : .75 };
  }
  function faimVoyage(S) {
    var c = S.choix;
    if (S.lourd) return { texte: o('Pfiou…') + ' Je pense être trop chargé…', conseil: 'Tout emporter alourdit le sac : chaque pas coûte plus d\'énergie.' };
    if (c.allure === 'courir' && c.nourriture === 'petite') return { texte: o('Grrr… mon ventre !') + ' J\'ai faim… Je n\'ai pas emporté assez à manger.', conseil: 'Courir vide très vite la réserve d\'énergie du corps.' };
    return { texte: o('Pfff…') + ' Je n\'ai plus de forces…', conseil: 'Mange en route, avant que ta réserve d\'énergie soit vide.' };
  }
  function froidVoyage(S) {
    var c = S.choix;
    if (!c.bois) return { texte: o('Brrr…') + ' Sans feu, je ne tiendrai pas jusqu\'au bout.', conseil: 'Il faut du bois pour faire du feu en route.' };
    if (c.allure === 'marcher' && !c.peaux) return { texte: o('Brrrrr…') + ' Ce froid me vide de mes forces… Il me faudrait de quoi me couvrir.', conseil: 'Sans protection, le corps perd sa chaleur très vite quand on marche.' };
    if (S.feux <= 0 && S.lourd) return { texte: o('Brrr…') + ' Je n\'ai plus de bois pour un troisième feu… Je suis trop chargé : j\'avance trop lentement.', conseil: 'Tout emporter alourdit le sac et ralentit la marche.' };
    if (S.feux <= 0) return { texte: o('Brrr…') + ' Je n\'ai plus de bois pour un autre feu…', conseil: 'N\'allume pas tes feux trop tôt : attends de vraiment grelotter.' };
    return { texte: o('Brrr…') + ' J\'ai trop attendu pour m\'arrêter… Je suis gelé.', conseil: 'Quand tu grelottes, fais un feu.' };
  }

  var T_VOYAGE = {
    id: 'voyage', nom: 'Le voyage', decor: 'steppe',
    texte: '<p>L\'hiver arrive. Une autre tribu vit de l\'autre côté de la steppe enneigée, à 12 km d\'ici.</p><p>Il faut la rejoindre avant la tempête. Bien se préparer, c\'est déjà la moitié du voyage.</p>',
    but: 'Rejoindre l\'autre campement',
    bouton: 'Revenir au campement',
    depart: function (S) {
      if (!S.p.choix) S.p.choix = {};
      S.choix = S.p.choix; S.phase = 'prep'; S.km = 0; S.t = 0; S.reserve = 1; S.chaleur = 0;
      S.food = 0; S.feux = 0; S.lourd = false; S.halte = false; S.corps = null; S.dits = {};
    },
    debut: function (S, E) {
      if (S.p.peauxVues) { E.dit(o('Hmm…') + ' Que faut-il emporter ?'); return; }
      return [
        function () { S.p.peauxVues = true; return E.revele({ icon: 'peaux', nom: 'Des peaux de bête', texte: o('Oh !') + ' Des peaux de bête… Elles gardent la chaleur du corps.' }); },
        function () { E.dit(o('Hmm…') + ' Que faut-il emporter ? Je dois tout préparer avant de partir.'); }
      ];
    },
    reprise: function (S, E) { E.dit(o('Hmm…') + ' Réfléchissons : que faut-il emporter, et à quelle allure partir ?'); },
    vue: function (S) {
      var c = S.choix, prep = S.phase === 'prep', objets = [];
      if (!prep) {
        if (c.peaux) objets.push({ id: 'peaux', nom: 'Peaux de bête', icon: 'peaux' });
        objets.push({ id: 'nourriture', nom: c.nourriture === 'grosse' ? 'Grosse réserve de nourriture' : 'Petite ration', icon: c.nourriture === 'grosse' ? 'sac' : 'viande', reserve: S.food / .6 });
        if (c.bois) objets.push({ id: 'bois', nom: 'Bois pour deux feux', icon: 'bois', reserve: S.feux / 2 });
      }
      return {
        scene: { km: S.km, halte: S.halte },
        hud: { reserve: S.reserve, chaleur: S.chaleur, corps: S.corps },
        but: { texte: 'Rejoindre l\'autre campement', cpt: prep ? [['Distance', KM + ' km']] : [['Distance', km(S.km) + ' / ' + KM + ' km'], ['Temps', S.t + ' h']] },
        objets: objets,
        choix: prep ? CHOIX : null,
        fx: { froid: clamp(-S.chaleur, 0, 1), fatigue: fatigue(S.reserve), tremble: S.chaleur <= -.75 }
      };
    },
    actions: function (S) {
      // L'allure est choisie une fois pour toutes au départ (pas d'interrupteur ici)
      var c = S.choix, prep = S.phase === 'prep', court = c.allure === 'courir';
      var pret = CHOIX.every(function (q) { return c[q.cle] !== undefined; });
      var r = rythme(S);
      return [
        { id: 'partir', col: 'action', label: 'Partir', icon: court ? 'courir' : 'marcher', go: prep, possible: prep && pret, off: prep ? 'Fais d\'abord les quatre choix' : 'En route !' },
        { id: 'avancer', col: 'action', label: court ? 'Courir 1 heure' : 'Marcher 1 heure', icon: court ? 'courir' : 'marcher', possible: !prep, off: 'Prépare d\'abord le voyage',
          apercu: prep ? null : { reserve: -(r.m + r.t), chaleur: -r.froid, corps: { mecanique: Math.min(1, r.m * 2.2), thermique: r.t * 2.2 } } },
        { id: 'manger', col: 'conso', teinte: 'baies', label: 'Manger', temps: 'une pause, sans feu', icon: c.nourriture === 'grosse' ? 'sac' : 'viande',
          compte: prep ? null : Math.round(S.food / PORTION), possible: !prep && S.food > .001, off: prep ? 'Pendant le voyage' : 'Plus rien à manger',
          apercu: prep ? null : { reserve: Math.min(PORTION, S.food, 1 - S.reserve), objets: { nourriture: -Math.min(PORTION, S.food) / .6 }, corps: { mecanique: 0, thermique: .05 } } },
        { id: 'halte', col: 'conso', teinte: 'feu', label: 'Faire un feu', temps: 'pour se réchauffer', icon: 'feudecamp', compte: prep ? null : S.feux,
          possible: !prep && S.feux > 0, off: prep ? 'Pendant le voyage' : (c.bois ? 'Plus de bois' : 'Pas de bois'),
          apercu: prep ? null : { chaleur: -S.chaleur, objets: { bois: -.5 }, corps: { mecanique: 0, thermique: .1 } } }
      ];
    },
    faire: function (S, id, E) {
      var c = S.choix;
      if (id === 'partir') {
        if (!CHOIX.every(function (q) { return c[q.cle] !== undefined; })) return null;
        S.phase = 'route'; S.food = c.nourriture === 'grosse' ? .6 : .15; S.feux = c.bois ? 2 : 0;
        // Charge : peaux 1,5, grosse réserve 2, bois 1 ; trop lourd à partir de 3,5 (peaux + grosse réserve, ou tout)
        S.lourd = (c.peaux ? 1.5 : 0) + (c.nourriture === 'grosse' ? 2 : 0) + (c.bois ? 1 : 0) >= 3.5;
        E.dit(c.allure === 'courir' ? o('Hop !') + ' C\'est parti, en courant !' : o('Allez…') + ' C\'est parti. Un pas après l\'autre.');
        return;
      }
      if (id === 'halte') {
        if (S.feux <= 0) return null;
        S.feux -= 1; S.chaleur = 0; S.halte = true; S.corps = { mecanique: 0, thermique: .1 };
        E.dit(o('Ahhh…') + ' Un feu ! Je me réchauffe.');
        return [1500, function () { S.halte = false; }];
      }
      // Manger : une pause, possible même sans feu ; elle redonne des forces mais ne réchauffe pas
      if (id === 'manger') {
        if (S.food <= .001) return null;
        var part = Math.min(PORTION, S.food);
        S.food -= part; S.reserve = Math.min(1, S.reserve + part); S.corps = null;
        E.dit(o('Miam !') + ' Une petite pause pour manger… mais j\'ai toujours aussi froid.');
        return;
      }
      var r = rythme(S);
      S.t += 1; S.km = Math.min(KM, S.km + r.v); S.reserve -= r.m + r.t; S.chaleur -= r.froid;
      S.corps = { mecanique: Math.min(1, r.m * 2.2), thermique: r.t * 2.2 };
      S.mvt = c.allure === 'courir' ? 'course' : 'marche';
      if (S.reserve <= .001) { S.reserve = 0; S.corps = null; return [function () { E.echec(faimVoyage(S)); return 0; }]; }
      if (S.chaleur <= -.999) { S.chaleur = -1; S.corps = null; return [function () { E.echec(froidVoyage(S)); return 0; }]; }
      if (S.km >= KM) return [
        function () { S.corps = null; E.dit(o('Youpi !') + ' Des tentes ! De la fumée ! J\'y suis !'); return 1500; },
        function () {
          E.gagne({ titre: 'Tu as rejoint l\'autre campement !', texte: c.allure === 'courir' ?
            '<p>En courant, tu es arrivé vite… grâce à ta grosse réserve de nourriture : courir vide très vite la réserve d\'énergie du corps.</p><p>Il y avait une autre solution : marcher, bien couvert de peaux.</p>' :
            '<p>Bien couvert, tu as marché sans te presser. Les peaux ont gardé la chaleur de ton corps : il en a perdu moins, et il lui est resté assez d\'énergie pour marcher.</p><p>Il y avait une autre solution : courir, avec une grosse réserve de nourriture.</p>' });
          return 0;
        }
      ];
      if (S.chaleur <= -.55) E.dit(o('Brrr…') + ' Je commence à grelotter… Un feu me ferait du bien.');
      else if (S.reserve <= .3) E.dit(o('Pfff…') + ' Je faiblis… Il faudrait manger.');
      else if (c.allure === 'courir' && !S.dits.course) { S.dits.course = true; E.dit(o('Hhh… hhh…') + ' En courant, j\'ai moins froid… mais je m\'essouffle vite.'); }
      else if (c.allure === 'marcher' && !c.peaux && !S.dits.vent) { S.dits.vent = true; E.dit(o('Brrr…') + ' Ce vent glacé me transperce.'); }
      else E.dit(o(c.allure === 'courir' ? 'Tap tap tap…' : 'Crouch, crouch…') + ' Encore ' + km(KM - S.km) + ' km.');
    },
    chaine: {
      titre: 'La chaîne du corps',
      consigne: '<p>Pendant le voyage, ton corps a converti l\'énergie de la nourriture en mouvement… et en chaleur.</p>',
      tache: 'Construis la chaîne de ton corps : des aliments jusqu\'aux deux énergies qu\'il produit.',
      aide: '<p><b>Ce qui est attendu :</b> une chaîne qui part des aliments et va jusqu\'aux <b>deux</b> énergies produites par ton corps.</p><ul>' +
        '<li><b>La source</b> (dans un encadré) : les <b>aliments</b>. Ils apportent de l\'' + fc('chimique') + '.</li>' +
        '<li><b>Le convertisseur</b> (dans un ovale) : l\'<b>être humain</b>. Il consomme l\'' + fc('chimique') + ' des aliments, et il produit de l\'' + fc('mecanique') + ' (marcher, courir) et de l\'' + fc('thermique') + ' (la chaleur du corps).</li></ul>' +
        '<p>Le corps produit deux énergies : glisse <b>deux flèches</b> à la sortie de l\'être humain, elles forment une fourche.</p>',
      sources: ['aliments', 'bois', 'soleil'], convs: ['humain', 'feudecamp', 'batons'],
      verifier: function (p) {
        return A.has(p, ['source:aliments', 'fleche:chimique', 'conv:humain', 'fleche:mecanique'], true) && A.has(p, ['source:aliments', 'fleche:chimique', 'conv:humain', 'fleche:thermique'], true);
      },
      bravo: 'Bravo ! Ton corps convertit l\'énergie chimique des aliments en énergie mécanique (le mouvement) et en énergie thermique (la chaleur).',
      mini: [['source', 'aliments'], ['fleche', 'chimique'], ['conv', 'humain'], ['fourche', [['mecanique'], ['thermique']]]]
    }
  };

  /* ==================================================================== ÉPOQUES === */
  window.HISTOIRE = [
    {
      id: 'e1', titre: 'Époque 1', nom: 'Survivre',
      tableaux: [T_NUIT, T_FEU, T_GROTTE, T_VOYAGE],
      fin: 'Tu as survécu grâce à l\'énergie : celle des aliments, du bois et de la graisse, que ton corps et le feu convertissent en mouvement, en chaleur et en lumière.',
      retenir: [
        { titre: 'Les formes d\'énergie rencontrées', html: '<ul class="formes-list">' +
          '<li>' + fl('chimique') + ' dans les aliments, le bois, la graisse</li><li>' + fl('thermique') + ' la chaleur</li>' +
          '<li>' + fl('lumineuse') + ' la lumière</li><li>' + fl('mecanique') + ' le mouvement</li></ul>' },
        { titre: 'Le Soleil, une source', html: '<p>Le jour, le Soleil chauffe et éclaire sans avoir besoin de rien : c\'est une <b>source</b> d\'énergie.</p>' +
          A.mini([['source', 'soleil'], ['fourche', [['lumineuse'], ['thermique']]]]) },
        { titre: 'Des convertisseurs', html: '<p>Le corps et le feu sont des <b>convertisseurs</b> : ils consomment de l\'énergie chimique et produisent d\'autres formes d\'énergie.</p>' +
          A.mini([['source', 'aliments'], ['fleche', 'chimique'], ['conv', 'humain'], ['fourche', [['mecanique'], ['thermique']]]]) +
          A.mini([['source', 'bois'], ['fleche', 'chimique'], ['conv', 'feudecamp'], ['fourche', [['thermique'], ['lumineuse']]]]) },
        { titre: 'Une réserve, des flèches', html: '<p>Une <b>jauge</b> montre une réserve d\'énergie : le bois du feu, la graisse de la lampe, les forces du corps.</p>' +
          '<p>Les <b>flèches</b> montrent l\'énergie qui en sort : plus elles sont larges, plus la réserve se vide vite.</p>' },
        { titre: 'Énergie utile, énergie perdue', html: '<p>Dans la grotte, l\'énergie <b>utile</b> de la torche est la lumière : sa chaleur est <b>perdue</b>. Pour le feu de camp, c\'est l\'inverse : on le fait surtout pour sa chaleur.</p>' },
        { titre: 'Garder sa chaleur', html: '<p>Les vêtements retiennent la chaleur du corps : il en perd moins, et il lui reste plus d\'énergie pour bouger.</p>' }
      ]
    }
  ];
})();
