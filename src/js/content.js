// Inhalte des Demonstrators. Alle Sachaussagen sind mit Quellen belegt (siehe SOURCES).
// Rahmungen je Themenwelt ändern weder Sachaussage noch Lösung noch Kompetenzziel.

export const THEMES = [
  { id: 'fussball', label: 'Fußball', icon: 'ball' },
  { id: 'weltall', label: 'Raketen & Weltall', icon: 'rakete' },
  { id: 'ritter', label: 'Ritter & Prinzessinnen', icon: 'krone' },
  { id: 'tiere', label: 'Tiere', icon: 'pfote' },
]

export const GROUP_SUGGESTIONS = [
  'Blaue Eulen',
  'Grüne Füchse',
  'Gelbe Laternen',
  'Rote Drachen',
  'Silberne Kompasse',
  'Orange Igel',
]

export const ROLES = ['Navigation', 'Protokoll', 'Recherche']

// Humorvolle Rückmeldungen je Themenwelt – deterministisch ausgewählt, nie zufällig.
export const FEEDBACK = {
  fussball: {
    right: ['Tor! Richtig gelöst.', 'Volltreffer – ab ins Kreuzeck!'],
    wrong: ['Knapp am Pfosten vorbei. Versucht es noch einmal!', 'Abseits! Noch ein Versuch.'],
  },
  weltall: {
    right: ['Landung geglückt – richtig!', 'Volltreffer im Orbit!'],
    wrong: ['Kurskorrektur nötig – versucht es noch einmal.', 'Houston, wir haben ein kleines Problem. Noch ein Versuch!'],
  },
  ritter: {
    right: ['Bei meiner Rüstung – richtig!', 'Hoch soll die Gruppe leben – richtig!'],
    wrong: ['Die Zugbrücke bleibt noch oben. Versucht es noch einmal!', 'Fast! Der Hofnarr kichert – noch ein Versuch.'],
  },
  tiere: {
    right: ['Da staunt sogar der Uhu – richtig!', 'Pfotenstark gelöst!'],
    wrong: ['Der Igel schüttelt den Kopf. Noch ein Versuch!', 'Fast! Die Spur führt woanders hin.'],
  },
}

export const ITEMS = {
  zirkel: { label: 'Baumeister-Zirkel', alt: 'Ein goldener Zirkel, wie ihn Baumeister zum Zeichnen von Bauplänen nutzen.' },
  scherbe: { label: 'Porzellanscherbe', alt: 'Eine weiße Porzellanscherbe mit blauem Muster.' },
  eimer: { label: 'Brunneneimer', alt: 'Ein Holzeimer mit Henkel, randvoll mit Wasser.' },
  fernrohr: { label: 'Fernrohr der Festungswache', alt: 'Ein goldenes Fernrohr auf einem Dreibein.' },
  feder: { label: 'Goldene Feder', alt: 'Eine geschwungene goldene Vogelfeder.' },
  haselnuss: { label: 'Haselnuss', alt: 'Eine braune Haselnuss mit grünem Hütchen.' },
}

// Koordinaten in der vereinfachten Sachsen-Karte (viewBox 0 0 420 320).
export const STATIONS = [
  {
    id: 'albrechtsburg',
    name: 'Albrechtsburg Meißen',
    town: 'Meißen',
    x: 210,
    y: 118,
    labelSide: 'left',
    final: true,
    teaser: 'Das Schloss auf dem Burgberg über der Elbe – hier beginnt die Geschichte des Meißner Porzellans.',
    games: ['a-baumeister', 'a-zeitstrahl'],
  },
  {
    id: 'koenigstein',
    name: 'Festung Königstein',
    town: 'Königstein',
    x: 285,
    y: 166,
    labelSide: 'right',
    teaser: 'Eine Festung hoch auf einem Felsen in der Sächsischen Schweiz.',
    games: ['k-brunnen', 'k-festung'],
  },
  {
    id: 'moritzburg',
    name: 'Schloss Moritzburg',
    town: 'Moritzburg',
    x: 237,
    y: 112,
    labelSide: 'right',
    teaser: 'Ein Jagdschloss auf einer Insel – mit einem Zimmer voller Federn.',
    games: ['m-federzimmer', 'm-zuordnen'],
  },
]

export const GAMES = {
  'a-baumeister': {
    station: 'albrechtsburg',
    type: 'quiz',
    title: 'Wer hat das geplant?',
    format: 'Quiz',
    competence: 'Informationen entnehmen',
    item: 'zirkel',
    framing: {
      fussball: 'Jedes Stadion braucht jemanden, der den Bauplan zeichnet. Auch die Albrechtsburg hatte so jemanden: einen Baumeister.',
      weltall: 'Bevor eine Rakete startet, plant ein Team jedes Teil. Bevor ein Schloss entsteht, plant ein Baumeister.',
      ritter: 'Burgen hatten dicke Mauern zum Verteidigen. Die Albrechtsburg sollte etwas Neues werden: ein Schloss zum Wohnen und Regieren.',
      tiere: 'Biber sind die Baumeister an der Elbe. Doch wer war der Baumeister hier oben auf dem Burgberg?',
    },
    question: 'Wer bekam 1471 den Auftrag, die Albrechtsburg zu bauen?',
    options: ['Arnold von Westfalen', 'Matthäus Daniel Pöppelmann', 'Johann Friedrich Böttger', 'August der Starke'],
    answer: 0,
    clue: 'Die Brüder Ernst und Albrecht regierten Sachsen gemeinsam. 1471 beauftragten sie den Baumeister Arnold von Westfalen. Er baute keine Wehrburg, sondern ein Wohnschloss. Deshalb gilt die Albrechtsburg als erster Schlossbau Deutschlands.',
    hints: [
      'Lest die Spurenkarte: Dort steht der Name des Baumeisters.',
      'Zwei falsche Antworten sind jetzt ausgegraut.',
    ],
    solved: 'Arnold von Westfalen bekam 1471 den Auftrag. Pöppelmann lebte über 250 Jahre später und baute zum Beispiel Schloss Moritzburg um. Böttger war an der Erfindung des europäischen Porzellans beteiligt.',
  },
  'a-zeitstrahl': {
    station: 'albrechtsburg',
    type: 'order',
    title: 'Der Zeitstrahl der Burg',
    format: 'Zeitstrahl ordnen',
    competence: 'Zeitliche Abfolgen herstellen',
    item: 'scherbe',
    framing: {
      fussball: 'Ein Spiel hat eine feste Reihenfolge: Anpfiff, Halbzeit, Abpfiff. Auch die Geschichte der Albrechtsburg hat eine.',
      weltall: 'Kein Countdown diesmal: Hier geht es vorwärts durch die Zeit, vom Bauauftrag bis zum Umzug der Porzellanmacher.',
      ritter: 'Der Hofchronist hat seine Seiten fallen lassen. Helft ihm, sie wieder in die richtige Reihenfolge zu bringen!',
      tiere: 'Ein Uhu im Turm hätte alles beobachten können – wenn er fast 400 Jahre alt geworden wäre.',
    },
    question: 'Bringt die Ereignisse in die richtige Reihenfolge. Das früheste gehört nach oben.',
    events: [
      { id: 'auftrag', text: 'Arnold von Westfalen bekommt den Bauauftrag für die Albrechtsburg.', year: '1471' },
      { id: 'boettger', text: 'Johann Friedrich Böttger wird auf der Festung Königstein festgehalten.', year: '1706–1707' },
      { id: 'manufaktur', text: 'Die erste europäische Porzellanmanufaktur zieht in die Albrechtsburg ein.', year: '1710' },
      { id: 'umzug', text: 'Die Porzellanmanufaktur zieht aus der Burg ins Meißner Triebischtal.', year: '1863' },
    ],
    startOrder: ['manufaktur', 'auftrag', 'umzug', 'boettger'],
    clue: 'Ab 1710 entstand in der Albrechtsburg Porzellan – über 150 Jahre lang, bis 1863. Johann Friedrich Böttger war an der Erfindung des europäischen Porzellans beteiligt. Vorher hatte ihn August der Starke auf der Festung Königstein festhalten lassen.',
    hints: [
      'Tipp: Erst muss das Schloss gebaut werden, bevor darin jemand arbeiten kann.',
      'Das erste und das letzte Ereignis zeigen jetzt ihre Jahreszahl.',
    ],
    solved: 'Die richtige Reihenfolge: 1471 Bauauftrag, 1706–1707 Böttger auf dem Königstein, 1710 Einzug der Porzellanmanufaktur, 1863 Umzug ins Triebischtal.',
  },
  'k-brunnen': {
    station: 'koenigstein',
    type: 'estimate',
    title: 'Wie tief ist der Brunnen?',
    format: 'Schätzfrage',
    competence: 'Größen schätzen und vergleichen',
    item: 'eimer',
    framing: {
      fussball: 'Ein Fußballfeld ist meist 105 Meter lang. Ist der Brunnen kürzer oder länger?',
      weltall: 'Die Mondrakete Saturn V war rund 110 Meter hoch. Würde sie in den Brunnen passen?',
      ritter: 'Die Festungswache lässt einen Eimer am Seil in den Fels hinab. Wie lang muss das Seil sein?',
      tiere: 'Eine ausgewachsene Giraffe ist etwa 5 Meter groß. Wie viele Giraffen müsste man übereinanderstellen?',
    },
    afterFraming: {
      fussball: 'Das sind fast anderthalb Fußballfelder!',
      weltall: 'Die Saturn V würde komplett hineinpassen – und es wäre noch viel Platz.',
      ritter: 'Das Seil der Festungswache muss also über 150 Meter lang sein.',
      tiere: 'Das sind etwa 30 Giraffen übereinander!',
    },
    question: 'Wie tief ist der Brunnen der Festung Königstein? Schätzt in Metern.',
    min: 0,
    max: 300,
    answer: 152.5,
    tolerance: 15,
    unit: 'Meter',
    clue: 'Die Festung steht auf einem Felsplateau, 240 Meter über der Elbe. Der Brunnen reicht nicht ganz bis hinunter auf die Höhe der Elbe – aber mehr als die Hälfte des Weges.',
    hints: ['Der Brunnen ist tiefer als 100 Meter.', 'Der Brunnen ist zwischen 140 und 160 Meter tief.'],
    solved: 'Der Brunnen ist 152,5 Meter tief. Bergleute aus dem Erzgebirge gruben ihn von 1563 bis 1569 in den Fels. Zuerst zog ein Pferd im Göpel das Wasser nach oben.',
  },
  'k-festung': {
    station: 'koenigstein',
    type: 'quiz',
    title: 'Die Festung auf dem Felsen',
    format: 'Quiz',
    competence: 'Schlussfolgern',
    item: 'fernrohr',
    framing: {
      fussball: 'Eine gute Abwehr steht sicher. Die Festung Königstein steht ganz besonders hoch und sicher.',
      weltall: 'Raumstationen kreisen hoch über der Erde. Die Festung Königstein thront hoch über der Elbe.',
      ritter: 'Burgen und Festungen wurden gebaut, um Angreifer abzuwehren. Wie gut hat das auf dem Königstein geklappt?',
      tiere: 'Gämsen klettern geschickt an steilen Felsen. Die Festung Königstein steht auf genau so einem Felsen.',
    },
    question: 'Wie oft wurde die Festung Königstein von Feinden eingenommen?',
    options: ['Kein einziges Mal', 'Einmal', 'Dreimal', 'In jedem Jahrhundert einmal'],
    answer: 0,
    clue: 'Die Festung liegt auf einem 9,5 Hektar großen Felsplateau, 240 Meter über der Elbe. Ringsum fallen steile Felswände ab.',
    hints: [
      'Denkt an die steilen Felswände: Wie leicht kommen Angreifer dort hinauf?',
      'Zwei falsche Antworten sind jetzt ausgegraut.',
    ],
    solved: 'Kein einziges Mal: Die Festung Königstein wurde nie eingenommen.',
  },
  'm-federzimmer': {
    station: 'moritzburg',
    type: 'quiz',
    title: 'Das seltene Prunkbett',
    format: 'Quiz',
    competence: 'Informationen entnehmen',
    item: 'feder',
    framing: {
      fussball: 'Fans schmücken das Stadion mit Fahnen und Schals. August der Starke ließ sein Schloss mit etwas ganz anderem schmücken.',
      weltall: 'Astronautinnen schlafen in der Raumstation im Schlafsack. Im Schloss Moritzburg steht ein viel prächtigeres Bett.',
      ritter: 'Königinnen und Könige liebten Pracht. Im Schloss Moritzburg steht ein Bett, das genau das zeigt.',
      tiere: 'Moritzburg war ein Jagdschloss mitten im Wald. Drinnen steht ein ganz besonderes Bett.',
    },
    question: 'Im Schloss Moritzburg steht ein sehr seltenes Prunkbett. Womit ist es geschmückt?',
    options: ['Mit über einer Million bunter Vogelfedern', 'Mit Porzellanscherben', 'Mit Hirschgeweihen', 'Mit Haselnussschalen'],
    answer: 0,
    clue: 'Herzog Moritz ließ hier von 1542 bis 1546 ein Jagdhaus bauen. August der Starke ließ es zu einem prächtigen Barockschloss umbauen. Zu den Schätzen gehört das Federzimmer – eine äußerst seltene Raumausstattung.',
    hints: ['Schaut auf die Spurenkarte: Wie heißt das Zimmer, in dem das Bett steht?', 'Zwei falsche Antworten sind jetzt ausgegraut.'],
    solved: 'Über eine Million bunter Vogelfedern schmücken das Prunkbett im Federzimmer. Hirschgeweihe gibt es im Schloss übrigens auch: Es besitzt eine der bedeutendsten Jagdtrophäensammlungen Europas.',
  },
  'm-zuordnen': {
    station: 'moritzburg',
    type: 'match',
    title: 'Wo gehört das hin?',
    format: 'Zuordnen',
    competence: 'Ordnen und vergleichen',
    item: 'haselnuss',
    framing: {
      fussball: 'Jede Spielerin hat ihre Position. Bringt jede Entdeckung auf die richtige Position!',
      weltall: 'Jeder Planet hat seine Umlaufbahn. Schickt jede Entdeckung auf die richtige!',
      ritter: 'Der Herold soll Botschaften an die richtigen Schlösser bringen. Helft ihm!',
      tiere: 'Jedes Tier hat sein Revier. Ordnet jede Entdeckung ihrem Ort zu!',
    },
    question: 'Ordnet jede Entdeckung dem richtigen Ort zu.',
    places: [
      { id: 'albrechtsburg', label: 'Albrechtsburg Meißen' },
      { id: 'koenigstein', label: 'Festung Königstein' },
      { id: 'moritzburg', label: 'Schloss Moritzburg' },
    ],
    pairs: [
      { id: 'brunnen', text: 'Ein 152,5 Meter tiefer Brunnen im Fels', place: 'koenigstein' },
      { id: 'porzellan', text: 'Die erste europäische Porzellanmanufaktur (ab 1710)', place: 'albrechtsburg' },
      { id: 'film', text: 'Drehort des Märchenfilms „Drei Haselnüsse für Aschenbrödel“', place: 'moritzburg' },
      { id: 'schlossbau', text: 'Gilt als erster Schlossbau Deutschlands', place: 'albrechtsburg' },
      { id: 'jagdhaus', text: 'Jagdhaus von Herzog Moritz (1542–1546)', place: 'moritzburg' },
    ],
    clue: 'Albrechtsburg Meißen: Schlossbau ab 1471, Porzellan von 1710 bis 1863. Festung Königstein: Felsplateau 240 Meter über der Elbe. Schloss Moritzburg: Jagdschloss von Herzog Moritz; hier wurde der Märchenfilm „Drei Haselnüsse für Aschenbrödel“ gedreht.',
    hints: ['Zwei Entdeckungen gehören zur Albrechtsburg, zwei zu Schloss Moritzburg.', 'Richtige Zuordnungen sind jetzt festgehalten, falsche wurden zurückgesetzt.'],
    solved: 'Alles am richtigen Ort! Übrigens: Der Film „Drei Haselnüsse für Aschenbrödel“ von 1973 wurde unter anderem in Moritzburg gedreht.',
  },
}

export const SOURCES = [
  { label: 'Albrechtsburg Meissen – Geschichte (Staatliche Schlösser, Burgen und Gärten Sachsen)', url: 'https://www.albrechtsburg-meissen.de/' },
  { label: 'Wikipedia: Albrechtsburg (Baubeginn 1471, Arnold von Westfalen, Porzellanmanufaktur 1710–1863)', url: 'https://de.wikipedia.org/wiki/Albrechtsburg' },
  { label: 'Festung Königstein – Brunnenhaus (152,5 m, 1563–1569)', url: 'https://www.festung-koenigstein.de/de/festungsplan-station/brunnenhaus.html' },
  { label: 'Wikipedia: Festung Königstein (240 m über der Elbe, 9,5 ha, nie eingenommen, Böttger 1706–1707)', url: 'https://de.wikipedia.org/wiki/Festung_K%C3%B6nigstein' },
  { label: 'Schloss Moritzburg (Federzimmer, Jagdtrophäen, Aschenbrödel-Drehort)', url: 'https://www.schloss-moritzburg.de/' },
  { label: 'Wikipedia: Schloss Moritzburg (Sachsen) (Jagdhaus 1542–1546)', url: 'https://de.wikipedia.org/wiki/Schloss_Moritzburg_(Sachsen)' },
]
