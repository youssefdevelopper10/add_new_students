"""Offline / no-key fallback: builds a full, structured joudada from templates.

Used when no DEEPSEEK_API_KEY is configured, when the network is unavailable,
or when the model returns unusable JSON. Always produces the same schema the
frontend expects, so the UI never breaks.
"""

from datetime import date

SUBJECT_LABELS = {
    "fr": {
        "arabe": "Arabe",
        "francais": "Langue française",
        "anglais": "Anglais",
        "espagnol": "Espagnol",
        "amazigh": "Langue amazighe",
        "maths": "Mathématiques",
        "sciences": "Sciences",
        "svt": "Sciences de la vie et de la Terre (SVT)",
        "pc": "Physique-Chimie",
        "informatique": "Informatique",
        "social": "Histoire-Géographie",
        "islamique": "Éducation islamique",
        "philosophie": "Philosophie",
        "economie": "Sciences économiques",
        "gestion": "Sciences de gestion",
        "droit": "Droit",
        "art": "Éducation artistique",
        "sport": "Éducation physique",
    },
    "ar": {
        "arabe": "اللغة العربية",
        "francais": "اللغة الفرنسية",
        "anglais": "اللغة الإنجليزية",
        "espagnol": "اللغة الإسبانية",
        "amazigh": "اللغة الأمازيغية",
        "maths": "الرياضيات",
        "sciences": "العلوم",
        "svt": "علوم الحياة والأرض",
        "pc": "الفيزياء والكيمياء",
        "informatique": "المعلوميات",
        "social": "التاريخ والجغرافيا",
        "islamique": "التربية الإسلامية",
        "philosophie": "الفلسفة",
        "economie": "العلوم الاقتصادية",
        "gestion": "علوم التدبير",
        "droit": "القانون",
        "art": "التربية الفنية",
        "sport": "التربية البدنية",
    },
    "en": {
        "arabe": "Arabic",
        "francais": "French language",
        "anglais": "English",
        "espagnol": "Spanish",
        "amazigh": "Amazigh language",
        "maths": "Mathematics",
        "sciences": "Science",
        "svt": "Life & Earth Sciences (SVT)",
        "pc": "Physics & Chemistry",
        "informatique": "Computer science",
        "social": "History & Geography",
        "islamique": "Islamic education",
        "philosophie": "Philosophy",
        "economie": "Economics",
        "gestion": "Management sciences",
        "droit": "Law",
        "art": "Art education",
        "sport": "Physical education",
    },
    "es": {
        "arabe": "Árabe",
        "francais": "Lengua francesa",
        "anglais": "Inglés",
        "espagnol": "Español",
        "amazigh": "Lengua amazigue",
        "maths": "Matemáticas",
        "sciences": "Ciencias",
        "svt": "Ciencias de la vida y de la Tierra (SVT)",
        "pc": "Física y Química",
        "informatique": "Informática",
        "social": "Historia y Geografía",
        "islamique": "Educación islámica",
        "philosophie": "Filosofía",
        "economie": "Ciencias económicas",
        "gestion": "Ciencias de la gestión",
        "droit": "Derecho",
        "art": "Educación artística",
        "sport": "Educación física",
    },
}

LEVEL_LABELS = {
    "fr": {
        "cp": "CP", "ce1": "CE1", "ce2": "CE2", "cm1": "CM1", "cm2": "CM2", "6ap": "6AP",
        "1ac": "1AC", "2ac": "2AC", "3ac": "3AC",
        "tc": "Tronc commun", "1bac": "1BAC", "2bac": "2BAC",
    },
    "ar": {
        "cp": "الأولى ابتدائي",
        "ce1": "الثانية ابتدائي",
        "ce2": "الثالثة ابتدائي",
        "cm1": "الرابعة ابتدائي",
        "cm2": "الخامسة ابتدائي",
        "6ap": "السادسة ابتدائي",
        "1ac": "الأولى إعدادي",
        "2ac": "الثانية إعدادي",
        "3ac": "الثالثة إعدادي",
        "tc": "الجذع المشترك",
        "1bac": "الأولى باكالوريا",
        "2bac": "الثانية باكالوريا",
    },
    "en": {
        "cp": "Grade 1", "ce1": "Grade 2", "ce2": "Grade 3", "cm1": "Grade 4", "cm2": "Grade 5", "6ap": "Grade 6",
        "1ac": "1st Middle School", "2ac": "2nd Middle School", "3ac": "3rd Middle School",
        "tc": "Common Core", "1bac": "1st Bac", "2bac": "2nd Bac",
    },
    "es": {
        "cp": "CP", "ce1": "CE1", "ce2": "CE2", "cm1": "CM1", "cm2": "CM2", "6ap": "6AP",
        "1ac": "1AC", "2ac": "2AC", "3ac": "3AC",
        "tc": "Tronco común", "1bac": "1BAC", "2bac": "2BAC",
    },
}

PHASE_TITLES = {
    "fr": [
        "Phase 1 : Mise en situation et découverte",
        "Phase 2 : Construction et entraînement",
        "Phase 3 : Évaluation et clôture",
    ],
    "ar": [
        "المرحلة 1: الانطلاق والاكتشاف",
        "المرحلة 2: البناء والتمرن",
        "المرحلة 3: التقويم والختام",
    ],
    "en": [
        "Phase 1: Warm-up and discovery",
        "Phase 2: Construction and practice",
        "Phase 3: Assessment and wrap-up",
    ],
    "es": [
        "Fase 1: Situación inicial y descubrimiento",
        "Fase 2: Construcción y práctica",
        "Fase 3: Evaluación y cierre",
    ],
}

MINUTES_LABEL = {"fr": "min", "ar": "دقيقة", "en": "min", "es": "min"}

DEFAULT_MATERIAL = {
    "fr": "Manuel scolaire, tableau et craie, fiches d'exercices, supports visuels",
    "ar": "الكتاب المدرسي، السبورة والطباشير، أوراق العمل، وسائل بصرية",
    "en": "Textbook, board and chalk, worksheets, visual aids",
    "es": "Libro de texto, pizarra y tiza, fichas de ejercicios, apoyos visuales",
}

TEXT = {
    "fr": {
        "lecon": "Séance de {subject} consacrée à « {title} » ({level}) : découverte guidée, construction des notions et réinvestissement.",
        "objectifs": [
            "Identifier les notions essentielles de « {title} ».",
            "Appliquer les acquis de « {title} » dans des situations variées.",
            "Exprimer oralement et par écrit ce qui a été compris.",
        ],
        "steps": [
            [
                (
                    "Mise en situation",
                    "Pose une question déclencheuse et relie « {title} » aux acquis précédents.",
                    "Écoute, répond et formule des hypothèses.",
                ),
                (
                    "Découverte",
                    "Présente la situation d'apprentissage{support} et guide l'observation.",
                    "Observe, décrit et découvre la notion.",
                ),
            ],
            [
                (
                    "Construction de la notion",
                    "Construit la notion de « {title} » avec les élèves et explicite la règle.",
                    "Participe, déduit et reformule la règle.",
                ),
                (
                    "Entraînement",
                    "Propose des exercices progressifs et corrige avec le groupe.",
                    "Réalise les exercices et justifie ses réponses.",
                ),
            ],
            [
                (
                    "Évaluation",
                    "Évalue les acquis par une activité courte et note ses observations.",
                    "Réalise l'évaluation et corrige ses erreurs.",
                ),
                (
                    "Clôture",
                    "Rappelle la synthèse de « {title} » et donne un exercice à la maison.",
                    "Écoute, reformule et note la synthèse.",
                ),
            ],
        ],
        "support": " à l'aide de : {material}",
        "competence": "Mobiliser les connaissances et les compétences liées à « {title} » dans des situations concrètes.",
        "notes": "",
    },
    "ar": {
        "lecon": "حصة في {subject} حول درس « {title} » ({level}): انطلاق واكتشاف، بناء للمفاهيم، تمرن وتقويم.",
        "objectifs": [
            "التعرف على المفاهيم الأساسية لدرس « {title} ».",
            "توظيف المكتسبات في وضعيات تعلمية متنوعة.",
            "التعبير شفويا وكتابيا عن الفهم.",
        ],
        "steps": [
            [
                (
                    "وضعية الانطلاق",
                    "يطرح سؤالا محفزا ويربط درس « {title} » بالمكتسبات السابقة.",
                    "يستمع ويجيب ويقترح فرضيات.",
                ),
                (
                    "الاكتشاف",
                    "يعرض وضعية التعلم{suptext} ويوجه الملاحظة.",
                    "يلاحظ ويصف ويكتشف المفهوم.",
                ),
            ],
            [
                (
                    "بناء المفهوم",
                    "يبني مفهوم « {title} » مع المتعلمين ويشرح القاعدة.",
                    "يشارك ويستنتج ويعيد صياغة القاعدة.",
                ),
                (
                    "التمرن",
                    "يقترح تمارين متدرجة ويصحح مع القسم.",
                    "ينجز التمارين ويبرر أجوبته.",
                ),
            ],
            [
                (
                    "التقويم",
                    "يقوم المكتسبات بنشاط قصير ويسجل ملاحظاته.",
                    "ينجز التقويم ويصحح أخطاءه.",
                ),
                (
                    "الختام",
                    "يذكر بخلاصة « {title} » ويقترح تمرينا منزليا.",
                    "يستمع ويعيد صياغة الخلاصة ويسجلها.",
                ),
            ],
        ],
        "support": " باستعمال: {material}",
        "competence": "توظيف مكتسبات درس « {title} » في وضعيات دالة.",
        "notes": "",
    },
    "en": {
        "lecon": "{subject} lesson on “{title}” ({level}): guided discovery, building key concepts and practice.",
        "objectifs": [
            "Identify the key concepts of “{title}”.",
            "Apply what was learned about “{title}” in varied situations.",
            "Express understanding orally and in writing.",
        ],
        "steps": [
            [
                (
                    "Warm-up",
                    "Asks a trigger question and links “{title}” to prior knowledge.",
                    "Listens, answers and suggests hypotheses.",
                ),
                (
                    "Discovery",
                    "Presents the learning situation{support} and guides observation.",
                    "Observes, describes and discovers the concept.",
                ),
            ],
            [
                (
                    "Building the concept",
                    "Builds the concept of “{title}” with learners and makes the rule explicit.",
                    "Participates, infers and restates the rule.",
                ),
                (
                    "Practice",
                    "Proposes graded exercises and corrects with the group.",
                    "Completes the exercises and justifies answers.",
                ),
            ],
            [
                (
                    "Assessment",
                    "Assesses learning with a short activity and records observations.",
                    "Takes the assessment and corrects mistakes.",
                ),
                (
                    "Wrap-up",
                    "Summarises “{title}” and gives a homework exercise.",
                    "Listens, restates and writes down the summary.",
                ),
            ],
        ],
        "support": " using: {material}",
        "competence": "Use knowledge and skills related to “{title}” in meaningful situations.",
        "notes": "",
    },
    "es": {
        "lecon": "Sesión de {subject} sobre «{title}» ({level}): descubrimiento guiado, construcción de los conceptos y aplicación.",
        "objectifs": [
            "Identificar los conceptos esenciales de «{title}».",
            "Aplicar lo aprendido sobre «{title}» en situaciones variadas.",
            "Expresar oralmente y por escrito lo comprendido.",
        ],
        "steps": [
            [
                (
                    "Situación inicial",
                    "Plantea una pregunta motivadora y relaciona «{title}» con los aprendizajes previos.",
                    "Escucha, responde y formula hipótesis.",
                ),
                (
                    "Descubrimiento",
                    "Presenta la situación de aprendizaje{support} y guía la observación.",
                    "Observa, describe y descubre el concepto.",
                ),
            ],
            [
                (
                    "Construcción del concepto",
                    "Construye el concepto de «{title}» con los alumnos y explicita la regla.",
                    "Participa, deduce y reformula la regla.",
                ),
                (
                    "Práctica",
                    "Propone ejercicios progresivos y corrige con el grupo.",
                    "Realiza los ejercicios y justifica sus respuestas.",
                ),
            ],
            [
                (
                    "Evaluación",
                    "Evalúa los aprendizajes con una actividad breve y anota sus observaciones.",
                    "Realiza la evaluación y corrige sus errores.",
                ),
                (
                    "Cierre",
                    "Recuerda la síntesis de «{title}» y propone un ejercicio para casa.",
                    "Escucha, reformula y anota la síntesis.",
                ),
            ],
        ],
        "support": " con ayuda de: {material}",
        "competence": "Movilizar los conocimientos y habilidades relacionados con «{title}» en situaciones concretas.",
        "notes": "",
    },
}


def split_duration(total):
    """Split a lesson duration into three 5-minute-aligned phases (30/50/20%)."""
    total = max(15, min(180, int(total)))
    first = max(5, round(total * 0.3 / 5) * 5)
    last = max(5, round(total * 0.2 / 5) * 5)
    middle = total - first - last
    if middle < 5:
        middle = 5
        while first + middle + last > total and first > 5:
            first -= 5
        while first + middle + last > total and last > 5:
            last -= 5
    return [first, middle, last]


def build_content(payload):
    lang = payload.get("language") or "fr"
    if lang not in TEXT:
        lang = "fr"
    subject = payload.get("subject") or "francais"
    title = payload["title"]
    material = (payload.get("material") or "").strip() or DEFAULT_MATERIAL[lang]
    subject_label = SUBJECT_LABELS[lang].get(subject, subject)
    level_label = LEVEL_LABELS[lang].get(payload.get("level"), payload.get("level", ""))

    fmt = {
        "title": title,
        "subject": subject_label,
        "level": level_label,
        "material": material,
    }
    support_key = "suptext" if lang == "ar" else "support"
    fmt[support_key] = TEXT[lang]["support"].format(**fmt) if payload.get("material") else ""

    durations = split_duration(payload["duration"])
    phases = []
    for index, phase_steps in enumerate(TEXT[lang]["steps"]):
        title_phase = "{} ({} {})".format(
            PHASE_TITLES[lang][index], durations[index], MINUTES_LABEL[lang]
        )
        phases.append(
            {
                "titre": title_phase,
                "etapes": [
                    {
                        "nom": nom.format(**fmt),
                        "prof": prof.format(**fmt),
                        "eleve": eleve.format(**fmt),
                    }
                    for nom, prof, eleve in phase_steps
                ],
            }
        )

    return {
        "meta": {
            "level": payload["level"],
            "subject": subject,
            "unit": payload.get("unit", ""),
            "title": title,
            "duration_min": payload["duration"],
            "language": lang,
            "date": date.today().isoformat(),
        },
        "lecon": TEXT[lang]["lecon"].format(**fmt),
        "objectifs": [item.format(**fmt) for item in TEXT[lang]["objectifs"]],
        "materiel": material,
        "phases": phases,
        "notes": payload.get("notes", ""),
        "competence": TEXT[lang]["competence"].format(**fmt),
        "prerequis": "",
        "evaluation": "",
        "remediation": "",
        "prolongement": "",
    }
