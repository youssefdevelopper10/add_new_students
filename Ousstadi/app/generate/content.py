"""Subject-aware content templates for Moroccan primary school joudadas.

Each profile is written for a specific subject and language. The engine fills
the {title} placeholder and distributes the lesson time across the phases.
"""

PHASE_TITLES = {
    "ar": [
        "المرحلة 1: الانطلاق والاكتشاف",
        "المرحلة 2: البناء والتمرن",
        "المرحلة 3: التقويم والختام",
    ],
    "fr": [
        "Phase 1 : Mise en situation et découverte",
        "Phase 2 : Construction et exercisation",
        "Phase 3 : Évaluation et clôture",
    ],
    "en": [
        "Phase 1: Warm-up and discovery",
        "Phase 2: Construction and practice",
        "Phase 3: Assessment and wrap-up",
    ],
}

PROFILES = {
    "arabe": {
        "ar": {
            "competence": "يتمكن المتعلم من قراءة نص «{title}» قراءة سليمة، وفهم مضمونه، والتعبير عنه شفويا وكتابيا باستعمال التراكيب والظواهر اللغوية المدروسة.",
            "objectifs": [
                "يقرأ المتعلم نص «{title}» قراءة سليمة ومعبرة.",
                "يستخرج الأفكار الأساسية ويشرح المفردات الجديدة.",
                "يوظف مكتسباته في إنتاج شفهي وكتابي حول «{title}».",
            ],
            "prerequis": "المكتسبات السابقة في القراءة والكتابة والتعبير الشفهي.",
            "materiel": "الكتاب المدرسي، السبورة، بطاقات الكلمات، صور داعمة، دفتر التمارين.",
            "phases": [
                {"steps": [
                    ("وضعية الانطلاق", "يطرح سؤالا محفزا حول «{title}» ويربطه بتجارب المتعلمين.", "يستمع، يجيب، ويقترح فرضيات."),
                    ("الاكتشاف", "يعرض النص ويوجه الملاحظة وطرح الأسئلة.", "يقرأ النص، يلاحظ، ويجيب عن الأسئلة."),
                ]},
                {"steps": [
                    ("بناء المفاهيم", "يشرح المفردات والتراكيب ويبني القاعدة مع المتعلمين.", "يشارك في بناء القاعدة ويستخرج الأمثلة."),
                    ("التمرن", "يقترح تمارين قراءة وتطبيق ويصحح.", "ينجز التمارين ويصحح أخطاءه."),
                ]},
                {"steps": [
                    ("التقويم", "يقوم مكتسبات المتعلمين من خلال وضعية تقويمية.", "ينجز التقويم ويعبر عن فهمه."),
                    ("الختام", "يذكر بخلاصة الدرس ويقترح نشاطا منزليا.", "يستمع، يسجل الخلاصة، وينجز النشاط."),
                ]},
            ],
            "evaluation": "وضعية تقويمية قصيرة تقيس فهم النص وتوظيف الظواهر اللغوية.",
            "remediation": "أنشطة دعم فردية للمتعلمين المتعثرين في القراءة أو التعبير.",
            "prolongement": "قراءة نص إضافي حول الموضوع وإنجاز بحث صغير.",
        },
        "fr": {
            "competence": "L'élève est capable de lire et comprendre le texte « {title} », d'en dégager le sens et de réinvestir les acquis dans une production orale et écrite.",
            "objectifs": [
                "Lire le texte « {title} » de manière fluide et expressive.",
                "Dégager les idées essentielles et expliquer le vocabulaire nouveau.",
                "Réinvestir les acquis dans une production écrite autour de « {title} ».",
            ],
            "prerequis": "Acquis antérieurs en lecture, vocabulaire et expression.",
            "materiel": "Manuel, tableau, cartes de vocabulaire, supports visuels, cahier d'exercices.",
            "phases": [
                {"steps": [
                    ("Mise en situation", "Pose une question déclencheuse sur « {title} » et relie le sujet au vécu des élèves.", "Écoute, répond et formule des hypothèses."),
                    ("Découverte", "Présente le texte et guide l'observation.", "Lit, observe et répond aux questions."),
                ]},
                {"steps": [
                    ("Construction", "Explique le vocabulaire et construit la règle avec les élèves.", "Participe, déduit et relève des exemples."),
                    ("Exercisation", "Propose des exercices de lecture et d'application, puis corrige.", "Réalise les exercices et corrige ses erreurs."),
                ]},
                {"steps": [
                    ("Évaluation", "Évalue les acquis à travers une situation d'évaluation.", "Réalise l'évaluation et exprime sa compréhension."),
                    ("Synthèse", "Rappelle la synthèse et propose un travail à la maison.", "Écoute, note la synthèse et fait le travail."),
                ]},
            ],
            "evaluation": "Situation d'évaluation courte portant sur la compréhension du texte et le réinvestissement des acquis.",
            "remediation": "Activités de soutien individualisées pour les élèves en difficulté de lecture ou d'expression.",
            "prolongement": "Lecture d'un texte complémentaire et petite recherche autour du thème.",
        },
        "en": {
            "competence": "The learner can read and understand the text “{title}”, identify its meaning, and reuse the acquired language in oral and written production.",
            "objectifs": [
                "Read the text “{title}” fluently and expressively.",
                "Identify the main ideas and explain new vocabulary.",
                "Reuse the acquired language in a short written production about “{title}”.",
            ],
            "prerequis": "Previous learning in reading, vocabulary and oral expression.",
            "materiel": "Textbook, board, vocabulary cards, visual aids, exercise book.",
            "phases": [
                {"steps": [
                    ("Warm-up", "Asks a trigger question about “{title}” and links it to learners' experience.", "Listens, answers and suggests hypotheses."),
                    ("Discovery", "Presents the text and guides observation.", "Reads, observes and answers questions."),
                ]},
                {"steps": [
                    ("Construction", "Explains vocabulary and builds the rule with learners.", "Participates, infers and collects examples."),
                    ("Practice", "Gives reading and application exercises, then corrects.", "Completes the exercises and corrects mistakes."),
                ]},
                {"steps": [
                    ("Assessment", "Assesses learning through a short evaluation task.", "Completes the assessment and expresses understanding."),
                    ("Wrap-up", "Summarises the lesson and gives homework.", "Listens, notes the summary and does the homework."),
                ]},
            ],
            "evaluation": "A short assessment task on text comprehension and reuse of the target language.",
            "remediation": "Individual support activities for learners who struggle with reading or expression.",
            "prolongement": "Read an extra text and do a small research task about the topic.",
        },
    },
    "francais": {
        "ar": {
            "competence": "يتمكن المتعلم من قراءة نص باللغة الفرنسية حول «{title}»، وفهم مضمونه، والتعبير عنه شفويا وكتابيا باستعمال التراكيب المدروسة.",
            "objectifs": [
                "يقرأ المتعلم نص «{title}» قراءة سليمة مع مراعاة النطق والتنغيم.",
                "يستخرج الأفكار الأساسية ويشرح المفردات الجديدة.",
                "يوظف التراكيب المدروسة في إنتاج شفهي وكتابي.",
            ],
            "prerequis": "المكتسبات السابقة في القراءة باللغة الفرنسية والمفردات الأساسية.",
            "materiel": "الكتاب المدرسي، السبورة، بطاقات المفردات، صور داعمة، دفتر التمارين.",
            "phases": [
                {"steps": [
                    ("وضعية الانطلاق", "يطرح سؤالا محفزا حول «{title}» ويستدعي تجارب المتعلمين.", "يستمع، يجيب، ويقترح فرضيات."),
                    ("الاكتشاف", "يعرض النص ويوجه الملاحظة والقراءة.", "يقرأ، يلاحظ، ويجيب عن الأسئلة."),
                ]},
                {"steps": [
                    ("بناء المفاهيم", "يشرح المفردات والتراكيب ويبني القاعدة.", "يشارك في بناء القاعدة ويستخرج الأمثلة."),
                    ("التمرن", "يقترح تمارين قراءة وتطبيق ويصحح.", "ينجز التمارين ويصحح أخطاءه."),
                ]},
                {"steps": [
                    ("التقويم", "يقوم مكتسبات المتعلمين بوضعية تقويمية.", "ينجز التقويم ويعبر عن فهمه."),
                    ("الختام", "يلخص الدرس ويقترح نشاطا منزليا.", "يسجل الخلاصة وينجز النشاط."),
                ]},
            ],
            "evaluation": "وضعية تقويمية قصيرة تقيس فهم النص وتوظيف التراكيب.",
            "remediation": "أنشطة دعم فردية في القراءة والمفردات.",
            "prolongement": "قراءة نص إضافي باللغة الفرنسية وإنجاز نشاط كتابي قصير.",
        },
        "fr": {
            "competence": "L'élève est capable de lire et comprendre un texte en français autour de « {title} », d'en dégager le sens et de réinvestir les acquis à l'oral et à l'écrit.",
            "objectifs": [
                "Lire le texte « {title} » avec fluidité et en respectant l'intonation.",
                "Dégager les idées essentielles et expliquer le vocabulaire nouveau.",
                "Réinvestir les structures étudiées dans une production orale et écrite.",
            ],
            "prerequis": "Acquis antérieurs en lecture en français et vocabulaire de base.",
            "materiel": "Manuel, tableau, cartes de vocabulaire, supports visuels, cahier d'exercices.",
            "phases": [
                {"steps": [
                    ("Mise en situation", "Pose une question déclencheuse sur « {title} » et rappelle le vécu des élèves.", "Écoute, répond et formule des hypothèses."),
                    ("Découverte", "Présente le texte et guide l'observation et la lecture.", "Lit, observe et répond aux questions."),
                ]},
                {"steps": [
                    ("Construction", "Explique le vocabulaire et les structures, puis construit la règle.", "Participe à la construction et relève des exemples."),
                    ("Exercisation", "Propose des exercices de lecture et d'application, puis corrige.", "Réalise les exercices et corrige ses erreurs."),
                ]},
                {"steps": [
                    ("Évaluation", "Évalue les acquis par une situation d'évaluation.", "Réalise l'évaluation et exprime sa compréhension."),
                    ("Synthèse", "Résume la leçon et propose un travail à la maison.", "Note la synthèse et fait le travail."),
                ]},
            ],
            "evaluation": "Situation d'évaluation courte sur la compréhension du texte et le réinvestissement des structures.",
            "remediation": "Activités de soutien individualisées en lecture et vocabulaire.",
            "prolongement": "Lecture d'un texte complémentaire en français et courte production écrite.",
        },
        "en": {
            "competence": "The learner can read and understand a French text about “{title}”, identify its meaning, and reuse the acquired language orally and in writing.",
            "objectifs": [
                "Read the text “{title}” fluently and with correct intonation.",
                "Identify the main ideas and explain new vocabulary.",
                "Reuse the studied structures in oral and written production.",
            ],
            "prerequis": "Previous French reading skills and basic vocabulary.",
            "materiel": "Textbook, board, vocabulary cards, visual aids, exercise book.",
            "phases": [
                {"steps": [
                    ("Warm-up", "Asks a trigger question about “{title}” and recalls learners' experience.", "Listens, answers and suggests hypotheses."),
                    ("Discovery", "Presents the text and guides observation and reading.", "Reads, observes and answers questions."),
                ]},
                {"steps": [
                    ("Construction", "Explains vocabulary and structures, then builds the rule.", "Participates in building the rule and collects examples."),
                    ("Practice", "Gives reading and application exercises, then corrects.", "Completes the exercises and corrects mistakes."),
                ]},
                {"steps": [
                    ("Assessment", "Assesses learning through an evaluation task.", "Completes the assessment and expresses understanding."),
                    ("Wrap-up", "Summarises the lesson and gives homework.", "Notes the summary and does the homework."),
                ]},
            ],
            "evaluation": "A short assessment task on text comprehension and reuse of the studied structures.",
            "remediation": "Individual support activities in reading and vocabulary.",
            "prolongement": "Read an extra French text and write a short response.",
        },
    },
    "maths": {
        "ar": {
            "competence": "يتمكن المتعلم من حل مسائل رياضية مرتبطة بـ«{title}»، وتوظيف المفاهيم والمهارات الحسابية في وضعيات دالة.",
            "objectifs": [
                "يتعرف على المفاهيم الرياضية المرتبطة بـ«{title}».",
                "ينجز الحسابات والعمليات بدقة ويشرح خطواته.",
                "يحل مسائل من الحياة اليومية باستعمال «{title}».",
            ],
            "prerequis": "المكتسبات الحسابية السابقة المرتبطة بالأعداد والعمليات.",
            "materiel": "السبورة، الأقلام الملونة، بطاقات الأعداد، أدوات الهندسة، أوراق التمارين.",
            "phases": [
                {"steps": [
                    ("وضعية الانطلاق", "يطرح مسألة من الحياة اليومية ترتبط بـ«{title}» ويستدعي المكتسبات.", "يقرأ المسألة ويقترح طرقا للحل."),
                    ("الاكتشاف", "يوجه المتعلمين لاكتشاف المفهوم الرياضي.", "يلاحظ، يجرب، ويقارن."),
                ]},
                {"steps": [
                    ("بناء القاعدة", "يشرح القاعدة أو التقنية ويقدم أمثلة.", "يشارك في بناء القاعدة ويطبق."),
                    ("التمرن", "يقترح تمارين متدرجة ويصحح.", "ينجز التمارين ويتحقق من النتائج."),
                ]},
                {"steps": [
                    ("التقويم", "يقوم مكتسبات المتعلمين بمسائل قصيرة.", "يحل المسائل ويشرح إجاباته."),
                    ("الختام", "يلخص القاعدة ويقترح تمرينا منزليا.", "يسجل الخلاصة وينجز التمرين."),
                ]},
            ],
            "evaluation": "مسائل قصيرة تقيس دقة الحساب وفهم المفهوم.",
            "remediation": "تمارين دعم متدرجة مع معالجة الأخطاء الشائعة.",
            "prolongement": "مسألة إضافية من الحياة اليومية أو لعبة رياضية.",
        },
        "fr": {
            "competence": "L'élève est capable de résoudre des problèmes liés à « {title} » et de mobiliser les concepts et techniques de calcul dans des situations concrètes.",
            "objectifs": [
                "Identifier les concepts mathématiques liés à « {title} ».",
                "Effectuer les calculs avec précision et expliquer sa démarche.",
                "Résoudre des problèmes de la vie quotidienne en utilisant « {title} ».",
            ],
            "prerequis": "Acquis antérieurs sur les nombres et les opérations.",
            "materiel": "Tableau, crayons de couleur, cartes de nombres, instruments de géométrie, fiches d'exercices.",
            "phases": [
                {"steps": [
                    ("Mise en situation", "Propose un problème de la vie quotidienne lié à « {title} » et rappelle les acquis.", "Lit le problème et propose des stratégies."),
                    ("Découverte", "Guide les élèves vers la découverte du concept.", "Observe, manipule et compare."),
                ]},
                {"steps": [
                    ("Construction", "Explique la règle ou la technique et donne des exemples.", "Participe à la construction et applique."),
                    ("Exercisation", "Propose des exercices progressifs et corrige.", "Réalise les exercices et vérifie les résultats."),
                ]},
                {"steps": [
                    ("Évaluation", "Évalue les acquis par de courts problèmes.", "Résout les problèmes et explique ses réponses."),
                    ("Synthèse", "Résume la règle et propose un exercice à la maison.", "Note la synthèse et fait l'exercice."),
                ]},
            ],
            "evaluation": "Courts problèmes évaluant la précision du calcul et la compréhension du concept.",
            "remediation": "Exercices de soutien progressifs avec traitement des erreurs fréquentes.",
            "prolongement": "Problème supplémentaire de la vie quotidienne ou jeu mathématique.",
        },
        "en": {
            "competence": "The learner can solve problems related to “{title}” and use mathematical concepts and calculation skills in meaningful situations.",
            "objectifs": [
                "Identify the mathematical concepts related to “{title}”.",
                "Calculate accurately and explain the steps.",
                "Solve everyday problems using “{title}”.",
            ],
            "prerequis": "Previous learning about numbers and operations.",
            "materiel": "Board, coloured pencils, number cards, geometry tools, worksheets.",
            "phases": [
                {"steps": [
                    ("Warm-up", "Poses an everyday problem related to “{title}” and recalls prior learning.", "Reads the problem and suggests strategies."),
                    ("Discovery", "Guides learners to discover the concept.", "Observes, manipulates and compares."),
                ]},
                {"steps": [
                    ("Construction", "Explains the rule or method and gives examples.", "Participates in building the rule and applies it."),
                    ("Practice", "Gives graded exercises and corrects.", "Completes the exercises and checks the results."),
                ]},
                {"steps": [
                    ("Assessment", "Assesses learning with short problems.", "Solves the problems and explains the answers."),
                    ("Wrap-up", "Summarises the rule and gives homework.", "Notes the summary and does the homework."),
                ]},
            ],
            "evaluation": "Short problems assessing calculation accuracy and understanding of the concept.",
            "remediation": "Graded support exercises with work on common mistakes.",
            "prolongement": "An extra everyday problem or a maths game.",
        },
    },
    "sciences": {
        "ar": {
            "competence": "يتمكن المتعلم من ملاحظة الظواهر العلمية المرتبطة بـ«{title}»، وطرح فرضيات، وإجراء تجارب بسيطة، واستخلاص النتائج.",
            "objectifs": [
                "يلاحظ ويصف الظاهرة المرتبطة بـ«{title}».",
                "يطرح فرضيات ويجري تجربة بسيطة لاختبارها.",
                "يستخلص النتائج ويعبر عنها بلغة علمية.",
            ],
            "prerequis": "ملاحظات ومعارف أولية حول الموضوع.",
            "materiel": "أدوات تجريب بسيطة، صور، فيديو، دفتر الملاحظات.",
            "phases": [
                {"steps": [
                    ("وضعية الانطلاق", "يعرض ظاهرة أو صورة مرتبطة بـ«{title}» ويطرح أسئلة.", "يلاحظ، يصف، ويطرح تساؤلات."),
                    ("صياغة الفرضيات", "يساعد المتعلمين على صياغة فرضيات قابلة للاختبار.", "يقترح فرضيات ويشرح توقعاته."),
                ]},
                {"steps": [
                    ("التجريب", "ينظم تجربة بسيطة ويوزع الأدوار.", "ينجز التجربة ويسجل الملاحظات."),
                    ("تحليل النتائج", "يوجه المقارنة بين النتائج والفرضيات.", "يقارن، يستنتج، ويناقش."),
                ]},
                {"steps": [
                    ("التقويم", "يقوم مدى فهم المتعلمين للظاهرة.", "يجيب عن أسئلة التقويم ويشرح."),
                    ("الختام", "يلخص النتائج ويقترح نشاطا علميا منزليا.", "يسجل الخلاصة وينجز النشاط."),
                ]},
            ],
            "evaluation": "أسئلة ووضعية قصيرة تقيس الملاحظة والاستنتاج.",
            "remediation": "إعادة التجربة مع دعم إضافي وشرح مبسط.",
            "prolongement": "بحث صغير أو تجربة منزلية آمنة حول الموضوع.",
        },
        "fr": {
            "competence": "L'élève est capable d'observer les phénomènes liés à « {title} », de formuler des hypothèses, de réaliser une expérience simple et d'en tirer des conclusions.",
            "objectifs": [
                "Observer et décrire le phénomène lié à « {title} ».",
                "Formuler des hypothèses et réaliser une expérience simple pour les tester.",
                "Tirer des conclusions et les exprimer dans un langage scientifique.",
            ],
            "prerequis": "Observations et connaissances initiales sur le sujet.",
            "materiel": "Petit matériel d'expérimentation, images, vidéo, carnet d'observations.",
            "phases": [
                {"steps": [
                    ("Mise en situation", "Présente un phénomène ou une image liée à « {title} » et pose des questions.", "Observe, décrit et formule des questions."),
                    ("Hypothèses", "Aide les élèves à formuler des hypothèses testables.", "Propose des hypothèses et explique ses attentes."),
                ]},
                {"steps": [
                    ("Expérimentation", "Organise une expérience simple et répartit les rôles.", "Réalise l'expérience et note les observations."),
                    ("Analyse", "Guide la comparaison entre résultats et hypothèses.", "Compare, conclut et discute."),
                ]},
                {"steps": [
                    ("Évaluation", "Évalue la compréhension du phénomène.", "Répond aux questions et explique."),
                    ("Synthèse", "Résume les résultats et propose une activité à la maison.", "Note la synthèse et fait l'activité."),
                ]},
            ],
            "evaluation": "Questions et situation courte évaluant l'observation et la conclusion.",
            "remediation": "Reprise de l'expérience avec un soutien supplémentaire et une explication simplifiée.",
            "prolongement": "Petite recherche ou expérience domestique sécurisée sur le thème.",
        },
        "en": {
            "competence": "The learner can observe the scientific phenomena related to “{title}”, make hypotheses, carry out a simple experiment, and draw conclusions.",
            "objectifs": [
                "Observe and describe the phenomenon related to “{title}”.",
                "Make hypotheses and carry out a simple experiment to test them.",
                "Draw conclusions and express them in scientific language.",
            ],
            "prerequis": "Initial observations and knowledge about the topic.",
            "materiel": "Simple experiment materials, pictures, video, observation notebook.",
            "phases": [
                {"steps": [
                    ("Warm-up", "Presents a phenomenon or picture related to “{title}” and asks questions.", "Observes, describes and asks questions."),
                    ("Hypotheses", "Helps learners formulate testable hypotheses.", "Suggests hypotheses and explains expectations."),
                ]},
                {"steps": [
                    ("Experiment", "Organises a simple experiment and assigns roles.", "Carries out the experiment and records observations."),
                    ("Analysis", "Guides comparison between results and hypotheses.", "Compares, concludes and discusses."),
                ]},
                {"steps": [
                    ("Assessment", "Assesses understanding of the phenomenon.", "Answers the questions and explains."),
                    ("Wrap-up", "Summarises results and gives a home activity.", "Notes the summary and does the activity."),
                ]},
            ],
            "evaluation": "Questions and a short task assessing observation and conclusion.",
            "remediation": "Repeat the experiment with extra support and a simplified explanation.",
            "prolongement": "A small research task or a safe home experiment on the topic.",
        },
    },
    "islamique": {
        "ar": {
            "competence": "يتمكن المتعلم من فهم المضامين التربوية لـ«{title}»، واستخلاص القيم والأحكام، وتوظيفها في سلوكه اليومي.",
            "objectifs": [
                "يقرأ النصوص الشرعية المرتبطة بـ«{title}» قراءة سليمة.",
                "يشرح معاني النصوص ويستخرج القيم والأحكام.",
                "يطبق ما تعلمه في مواقف من حياته اليومية.",
            ],
            "prerequis": "المعارف الإسلامية السابقة والقيم المكتسبة.",
            "materiel": "الكتاب المدرسي، السبورة، بطاقات الآيات والأحاديث، صور تربوية.",
            "phases": [
                {"steps": [
                    ("وضعية الانطلاق", "يطرح وضعية تربوية مرتبطة بـ«{title}» ويستدعي المكتسبات.", "يستمع، يشارك، ويبدي رأيه."),
                    ("الاكتشاف", "يعرض النصوص الشرعية ويوجه قراءتها.", "يقرأ النصوص ويحاول فهم معانيها."),
                ]},
                {"steps": [
                    ("الشرح والتحليل", "يشرح المفردات والمعاني ويستخرج القيم.", "يشارك في الشرح ويستخرج القيم والأحكام."),
                    ("التطبيق", "يقترح وضعيات تطبيقية ويوجه المناقشة.", "يطبق القيم في وضعيات ويحلل سلوكاته."),
                ]},
                {"steps": [
                    ("التقويم", "يقوم مدى فهم المتعلمين واستيعابهم للقيم.", "يجيب عن أسئلة التقويم ويعبر عن فهمه."),
                    ("الختام", "يذكر بخلاصة الدرس ويحث على التطبيق.", "يسجل الخلاصة ويتعهد بالتطبيق."),
                ]},
            ],
            "evaluation": "أسئلة ووضعية تربوية تقيس الفهم واستخلاص القيم.",
            "remediation": "أنشطة دعم ومراجعة للنصوص والقيم الأساسية.",
            "prolongement": "بحث صغير عن سيرة أو قيمة مرتبطة بالموضوع.",
        },
        "fr": {
            "competence": "L'élève est capable de comprendre les contenus éducatifs de « {title} », d'en dégager les valeurs et les règles, et de les appliquer dans sa vie quotidienne.",
            "objectifs": [
                "Lire correctement les textes religieux liés à « {title} ».",
                "Expliquer le sens des textes et en dégager les valeurs et les règles.",
                "Appliquer ces valeurs dans des situations de la vie quotidienne.",
            ],
            "prerequis": "Connaissances islamiques antérieures et valeurs acquises.",
            "materiel": "Manuel, tableau, cartes de versets et de hadiths, supports éducatifs.",
            "phases": [
                {"steps": [
                    ("Mise en situation", "Propose une situation éducative liée à « {title} » et rappelle les acquis.", "Écoute, participe et donne son avis."),
                    ("Découverte", "Présente les textes religieux et guide leur lecture.", "Lit les textes et cherche à en comprendre le sens."),
                ]},
                {"steps": [
                    ("Explication", "Explique le vocabulaire et le sens, puis dégage les valeurs.", "Participe à l'explication et dégage valeurs et règles."),
                    ("Application", "Propose des situations d'application et anime la discussion.", "Applique les valeurs et analyse ses comportements."),
                ]},
                {"steps": [
                    ("Évaluation", "Évalue la compréhension et l'appropriation des valeurs.", "Répond aux questions et exprime sa compréhension."),
                    ("Synthèse", "Rappelle la synthèse et encourage l'application.", "Note la synthèse et s'engage à l'appliquer."),
                ]},
            ],
            "evaluation": "Questions et situation éducative évaluant la compréhension et les valeurs dégagées.",
            "remediation": "Activités de soutien et révision des textes et valeurs essentielles.",
            "prolongement": "Petite recherche sur une valeur ou une biographie liée au thème.",
        },
        "en": {
            "competence": "The learner can understand the educational content of “{title}”, identify its values and rulings, and apply them in daily life.",
            "objectifs": [
                "Read the religious texts related to “{title}” correctly.",
                "Explain the meaning of the texts and identify values and rulings.",
                "Apply these values in everyday situations.",
            ],
            "prerequis": "Previous Islamic knowledge and acquired values.",
            "materiel": "Textbook, board, verse and hadith cards, educational pictures.",
            "phases": [
                {"steps": [
                    ("Warm-up", "Presents an educational situation related to “{title}” and recalls prior learning.", "Listens, participates and gives an opinion."),
                    ("Discovery", "Presents the religious texts and guides reading.", "Reads the texts and tries to understand their meaning."),
                ]},
                {"steps": [
                    ("Explanation", "Explains vocabulary and meaning, then identifies values.", "Participates and identifies values and rulings."),
                    ("Application", "Gives application situations and leads the discussion.", "Applies the values and analyses behaviour."),
                ]},
                {"steps": [
                    ("Assessment", "Assesses understanding and appropriation of values.", "Answers questions and expresses understanding."),
                    ("Wrap-up", "Summarises the lesson and encourages application.", "Notes the summary and commits to applying it."),
                ]},
            ],
            "evaluation": "Questions and an educational situation assessing understanding and values.",
            "remediation": "Support activities and revision of key texts and values.",
            "prolongement": "A small research task on a value or biography related to the topic.",
        },
    },
    "social": {
        "ar": {
            "competence": "يتمكن المتعلم من فهم الظواهر الاجتماعية والتاريخية والجغرافية المرتبطة بـ«{title}»، وتوظيف الوثائق والخرائط لبناء المعرفة.",
            "objectifs": [
                "يقرأ الوثائق والخرائط المرتبطة بـ«{title}» ويستخرج المعلومات.",
                "يفسر الظواهر الاجتماعية أو التاريخية ويقارنها.",
                "يعبر عن موقفه ويقترح حلولا أو مبادرات.",
            ],
            "prerequis": "معارف أولية حول المجتمع والتاريخ والجغرافيا.",
            "materiel": "خرائط، وثائق، صور، أطلس، السبورة.",
            "phases": [
                {"steps": [
                    ("وضعية الانطلاق", "يعرض وثيقة أو صورة مرتبطة بـ«{title}» ويطرح أسئلة.", "يلاحظ، يصف، ويطرح تساؤلات."),
                    ("استكشاف الوثائق", "يوجه قراءة الوثائق والخرائط.", "يقرأ الوثائق ويستخرج المعلومات."),
                ]},
                {"steps": [
                    ("التحليل والتفسير", "يساعد على تفسير الظاهرة وربطها بالسياق.", "يحلل، يقارن، ويستنتج."),
                    ("التفاعل", "ينظم مناقشة حول الموضوع.", "يشارك في المناقشة ويعبر عن رأيه."),
                ]},
                {"steps": [
                    ("التقويم", "يقوم قدرة المتعلم على التحليل والتعبير.", "يجيب عن أسئلة التقويم ويبرر موقفه."),
                    ("الختام", "يلخص الدرس ويقترح نشاطا بحثيا.", "يسجل الخلاصة وينجز النشاط."),
                ]},
            ],
            "evaluation": "أسئلة ووضعية تقيس قراءة الوثائق والتحليل والتعبير.",
            "remediation": "دعم في قراءة الخرائط والوثائق وتنظيم المعلومات.",
            "prolongement": "بحث صغير أو زيارة افتراضية مرتبطة بالموضوع.",
        },
        "fr": {
            "competence": "L'élève est capable de comprendre les phénomènes sociaux, historiques et géographiques liés à « {title} » et d'utiliser documents et cartes pour construire son savoir.",
            "objectifs": [
                "Lire les documents et cartes liés à « {title} » et en extraire les informations.",
                "Interpréter et comparer les phénomènes sociaux ou historiques.",
                "Exprimer son point de vue et proposer des solutions ou des initiatives.",
            ],
            "prerequis": "Connaissances initiales sur la société, l'histoire et la géographie.",
            "materiel": "Cartes, documents, images, atlas, tableau.",
            "phases": [
                {"steps": [
                    ("Mise en situation", "Présente un document ou une image liée à « {title} » et pose des questions.", "Observe, décrit et formule des questions."),
                    ("Exploration", "Guide la lecture des documents et des cartes.", "Lit les documents et extrait les informations."),
                ]},
                {"steps": [
                    ("Analyse", "Aide à interpréter le phénomène et à le relier au contexte.", "Analyse, compare et conclut."),
                    ("Interaction", "Organise une discussion sur le sujet.", "Participe à la discussion et exprime son avis."),
                ]},
                {"steps": [
                    ("Évaluation", "Évalue la capacité d'analyse et d'expression.", "Répond aux questions et justifie son point de vue."),
                    ("Synthèse", "Résume la leçon et propose une activité de recherche.", "Note la synthèse et fait l'activité."),
                ]},
            ],
            "evaluation": "Questions et situation évaluant la lecture de documents, l'analyse et l'expression.",
            "remediation": "Soutien en lecture de cartes et de documents et en organisation des informations.",
            "prolongement": "Petite recherche ou visite virtuelle liée au thème.",
        },
        "en": {
            "competence": "The learner can understand the social, historical and geographical phenomena related to “{title}” and use documents and maps to build knowledge.",
            "objectifs": [
                "Read the documents and maps related to “{title}” and extract information.",
                "Interpret and compare social or historical phenomena.",
                "Express an opinion and suggest solutions or initiatives.",
            ],
            "prerequis": "Initial knowledge about society, history and geography.",
            "materiel": "Maps, documents, pictures, atlas, board.",
            "phases": [
                {"steps": [
                    ("Warm-up", "Presents a document or picture related to “{title}” and asks questions.", "Observes, describes and asks questions."),
                    ("Exploration", "Guides reading of documents and maps.", "Reads the documents and extracts information."),
                ]},
                {"steps": [
                    ("Analysis", "Helps interpret the phenomenon and link it to context.", "Analyses, compares and concludes."),
                    ("Interaction", "Organises a discussion about the topic.", "Participates in the discussion and expresses an opinion."),
                ]},
                {"steps": [
                    ("Assessment", "Assesses analysis and expression skills.", "Answers questions and justifies the opinion."),
                    ("Wrap-up", "Summarises the lesson and gives a research activity.", "Notes the summary and does the activity."),
                ]},
            ],
            "evaluation": "Questions and a task assessing document reading, analysis and expression.",
            "remediation": "Support in reading maps and documents and organising information.",
            "prolongement": "A small research task or virtual visit related to the topic.",
        },
    },
    "art": {
        "ar": {
            "competence": "يتمكن المتعلم من التعبير الفني حول «{title}» باستعمال الخامات والتقنيات المناسبة، وتذوق الأعمال الفنية.",
            "objectifs": [
                "يلاحظ ويصف عناصر العمل الفني المرتبط بـ«{title}».",
                "يجرب تقنيات وخامات متنوعة لإنتاج عمل فني.",
                "يعبر عن إحساسه ويقدر أعمال الآخرين.",
            ],
            "prerequis": "تجارب أولية في الرسم والتلوين والملاحظة.",
            "materiel": "ألوان، ورق، فرشاة، خامات معاد تدويرها، صور فنية.",
            "phases": [
                {"steps": [
                    ("وضعية الانطلاق", "يعرض عملا فنيا أو صورة مرتبطة بـ«{title}» ويطرح أسئلة.", "يلاحظ، يصف، ويعبر عن إحساسه."),
                    ("الاكتشاف", "يوجه ملاحظة العناصر الفنية والتقنيات.", "يتعرف على العناصر والتقنيات."),
                ]},
                {"steps": [
                    ("التجريب", "يقدم خامات وتقنيات ويوجه التجريب.", "يجرب، يرسم، ويلون."),
                    ("الإنتاج", "يرافق المتعلمين أثناء إنجاز أعمالهم.", "ينجز عملا فنيا يعبر عن الموضوع."),
                ]},
                {"steps": [
                    ("التقويم", "ينظم عرض الأعمال ومناقشتها.", "يعرض عمله ويقدر أعمال الآخرين."),
                    ("الختام", "يلخص المكتسبات ويقترح نشاطا فنيا.", "يسجل الخلاصة وينجز النشاط."),
                ]},
            ],
            "evaluation": "ملاحظة الإنتاج الفني والتعبير عن الإحساس وتقدير أعمال الآخرين.",
            "remediation": "دعم فردي في استعمال الخامات وتقنيات الرسم والتلوين.",
            "prolongement": "إنجاز عمل فني منزلي أو زيارة معرض افتراضي.",
        },
        "fr": {
            "competence": "L'élève est capable de s'exprimer artistiquement autour de « {title} » en utilisant des matériaux et techniques adaptés, et d'apprécier des œuvres.",
            "objectifs": [
                "Observer et décrire les éléments de l'œuvre liée à « {title} ».",
                "Expérimenter des techniques et matériaux variés pour produire une œuvre.",
                "Exprimer son ressenti et apprécier les œuvres des autres.",
            ],
            "prerequis": "Premières expériences en dessin, coloriage et observation.",
            "materiel": "Couleurs, papier, pinceaux, matériaux recyclés, images d'œuvres.",
            "phases": [
                {"steps": [
                    ("Mise en situation", "Présente une œuvre ou une image liée à « {title} » et pose des questions.", "Observe, décrit et exprime son ressenti."),
                    ("Découverte", "Guide l'observation des éléments artistiques et des techniques.", "Repère les éléments et les techniques."),
                ]},
                {"steps": [
                    ("Expérimentation", "Propose des matériaux et techniques et guide l'essai.", "Essaie, dessine et colorie."),
                    ("Production", "Accompagne les élèves pendant la réalisation.", "Réalise une œuvre exprimant le thème."),
                ]},
                {"steps": [
                    ("Évaluation", "Organise l'exposition des travaux et la discussion.", "Présente son travail et apprécie celui des autres."),
                    ("Synthèse", "Résume les acquis et propose une activité artistique.", "Note la synthèse et fait l'activité."),
                ]},
            ],
            "evaluation": "Observation de la production artistique, de l'expression du ressenti et de l'appréciation des œuvres.",
            "remediation": "Soutien individuel dans l'usage des matériaux et des techniques de dessin et de coloriage.",
            "prolongement": "Réaliser une œuvre à la maison ou visiter une exposition virtuelle.",
        },
        "en": {
            "competence": "The learner can express themselves artistically around “{title}” using suitable materials and techniques, and appreciate works of art.",
            "objectifs": [
                "Observe and describe the elements of the artwork related to “{title}”.",
                "Experiment with various techniques and materials to produce an artwork.",
                "Express feelings and appreciate others' work.",
            ],
            "prerequis": "Early experience in drawing, colouring and observation.",
            "materiel": "Colours, paper, brushes, recycled materials, pictures of artworks.",
            "phases": [
                {"steps": [
                    ("Warm-up", "Presents an artwork or picture related to “{title}” and asks questions.", "Observes, describes and expresses feelings."),
                    ("Discovery", "Guides observation of artistic elements and techniques.", "Identifies the elements and techniques."),
                ]},
                {"steps": [
                    ("Experimentation", "Provides materials and techniques and guides experimentation.", "Experiments, draws and colours."),
                    ("Production", "Supports learners while they create.", "Produces an artwork expressing the theme."),
                ]},
                {"steps": [
                    ("Assessment", "Organises a display of the works and a discussion.", "Presents the work and appreciates others' work."),
                    ("Wrap-up", "Summarises learning and gives an art activity.", "Notes the summary and does the activity."),
                ]},
            ],
            "evaluation": "Observation of the artwork, expression of feelings and appreciation of others' work.",
            "remediation": "Individual support in using materials and drawing and colouring techniques.",
            "prolongement": "Create an artwork at home or visit a virtual exhibition.",
        },
    },
    "sport": {
        "ar": {
            "competence": "يتمكن المتعلم من أداء المهارات الحركية المرتبطة بـ«{title}» بثقة، واحترام قواعد اللعب والتعاون مع الفريق.",
            "objectifs": [
                "يؤدي المهارات الحركية الأساسية المرتبطة بـ«{title}».",
                "يطبق قواعد اللعب ويحترم الخصم والفريق.",
                "يشارك بانتظام ويحافظ على سلامته وسلامة الآخرين.",
            ],
            "prerequis": "لياقة بدنية أساسية ومهارات حركية أولية.",
            "materiel": "كرة، أقماع، صافرة، ساحة، أعلام.",
            "phases": [
                {"steps": [
                    ("الإحماء", "ينظم إحماء بدنيا مناسبا ويشرح الهدف.", "ينجز تمارين الإحماء بانتظام."),
                    ("الاكتشاف", "يقدم المهارة ويوضح الحركات الأساسية.", "يلاحظ ويجرب الحركة."),
                ]},
                {"steps": [
                    ("التدريب", "ينظم تمارين متدرجة لتعلم المهارة.", "يكرر التمارين ويصحح حركاته."),
                    ("التطبيق", "ينظم لعبة تطبيقية ويوزع الأدوار.", "يطبق المهارة في اللعب ويتعاون."),
                ]},
                {"steps": [
                    ("التقويم", "يلاحظ أداء المتعلمين ويقدم ملاحظات.", "يؤدي المهارة ويقبل الملاحظات."),
                    ("الختام", "ينظم تمارين تهدئة ويلخص الدرس.", "ينجز التهدئة ويستمع للخلاصة."),
                ]},
            ],
            "evaluation": "ملاحظة أداء المهارة واحترام القواعد أثناء اللعب.",
            "remediation": "تمارين مبسطة وإعادة شرح الحركة مع دعم فردي.",
            "prolongement": "نشاط حركي منزلي بسيط أو لعبة مع الأسرة.",
        },
        "fr": {
            "competence": "L'élève est capable d'exécuter les habiletés motrices liées à « {title} » avec assurance, de respecter les règles du jeu et de coopérer avec l'équipe.",
            "objectifs": [
                "Exécuter les habiletés motrices de base liées à « {title} ».",
                "Appliquer les règles du jeu et respecter adversaires et coéquipiers.",
                "Participer régulièrement et préserver sa sécurité et celle des autres.",
            ],
            "prerequis": "Condition physique de base et premières habiletés motrices.",
            "materiel": "Ballon, plots, sifflet, terrain, fanions.",
            "phases": [
                {"steps": [
                    ("Échauffement", "Organise un échauffement adapté et explique l'objectif.", "Réalise les exercices d'échauffement."),
                    ("Découverte", "Présente l'habileté et montre les mouvements de base.", "Observe et essaie le mouvement."),
                ]},
                {"steps": [
                    ("Entraînement", "Organise des exercices progressifs pour apprendre l'habileté.", "Répète les exercices et corrige ses mouvements."),
                    ("Application", "Organise un jeu d'application et répartit les rôles.", "Applique l'habileté en jeu et coopère."),
                ]},
                {"steps": [
                    ("Évaluation", "Observe les performances et donne des retours.", "Exécute l'habileté et accepte les remarques."),
                    ("Synthèse", "Organise un retour au calme et résume la leçon.", "Fait le retour au calme et écoute la synthèse."),
                ]},
            ],
            "evaluation": "Observation de l'habileté et du respect des règles pendant le jeu.",
            "remediation": "Exercices simplifiés et réexplication du mouvement avec soutien individuel.",
            "prolongement": "Activité physique simple à la maison ou jeu en famille.",
        },
        "en": {
            "competence": "The learner can perform the motor skills related to “{title}” confidently, respect the rules of the game, and cooperate with the team.",
            "objectifs": [
                "Perform the basic motor skills related to “{title}”.",
                "Apply the rules of the game and respect opponents and teammates.",
                "Participate regularly and keep themselves and others safe.",
            ],
            "prerequis": "Basic fitness and early motor skills.",
            "materiel": "Ball, cones, whistle, field, flags.",
            "phases": [
                {"steps": [
                    ("Warm-up", "Organises a suitable warm-up and explains the goal.", "Performs the warm-up exercises."),
                    ("Discovery", "Presents the skill and demonstrates the basic movements.", "Observes and tries the movement."),
                ]},
                {"steps": [
                    ("Training", "Organises graded exercises to learn the skill.", "Repeats the exercises and corrects movements."),
                    ("Application", "Organises a practice game and assigns roles.", "Applies the skill in the game and cooperates."),
                ]},
                {"steps": [
                    ("Assessment", "Observes performance and gives feedback.", "Performs the skill and accepts feedback."),
                    ("Wrap-up", "Organises a cool-down and summarises the lesson.", "Cools down and listens to the summary."),
                ]},
            ],
            "evaluation": "Observation of the skill and respect for the rules during the game.",
            "remediation": "Simplified exercises and re-explanation of the movement with individual support.",
            "prolongement": "A simple physical activity at home or a family game.",
        },
    },
}
