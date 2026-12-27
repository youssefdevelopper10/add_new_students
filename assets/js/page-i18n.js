/* ============================================================
   page-i18n.js — traductions EN / AR des pages d'information
   (Tarifs, FAQ, À propos, Contact, CGU, CGV, Mentions légales,
   Remboursement, Confidentialité). Le FR reste le HTML d'origine.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  if (!NS) return;

  const PAGES = {
    "tarifs.html": {
      en: {
        title: "Pricing — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>Pricing</h1><span class="count-pill">Annual access</span></div>
<hr class="doc-rule">
<p class="doc-lead">One simple price to prepare all your joudadas for a full year.</p>
<section class="pricing-card">
  <div class="pricing-head">
    <span class="badge badge-accent">Fiches.ma</span>
    <h2>Annual teacher access</h2>
    <p class="pricing-price"><strong>299</strong> <span>MAD / year</span></p>
    <p class="muted">No free trial — access is activated manually after payment.</p>
  </div>
  <ul class="pricing-list">
    <li>Reasonable unlimited generation of joudadas (anti-abuse quota: 20 sheets/hour)</li>
    <li>All levels: primary, middle and high school</li>
    <li>All subjects of the Moroccan curriculum</li>
    <li>Sheets in French, Arabic, English or Spanish</li>
    <li><strong>Word (.docx)</strong> and <strong>PDF</strong> downloads ready to print</li>
    <li>Saving, library, favourites and link sharing</li>
    <li>Customisable designs and colours</li>
    <li>Messaging with the administrator and notifications</li>
  </ul>
  <div class="pricing-cta">
    <a class="btn btn-primary btn-lg" href="mailto:youssefcontact13@gmail.com?subject=Fiches.ma%20activation%20-%20Annual%20access%20299%20MAD&body=Hello%2C%0A%0AI%20would%20like%20to%20activate%20my%20annual%20Fiches.ma%20access%20(299%20MAD%2Fyear).%0A%0APlease%20send%20me%20the%20payment%20instructions.">Request activation</a>
    <a class="btn btn-secondary btn-lg" href="auth.html?mode=signup">Create an account</a>
  </div>
  <p class="pricing-note"><strong>Manual payment:</strong> create your account, then contact the administrator at <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> to receive the payment instructions (bank transfer, Cash Plus or Wafacash). Then send your proof of payment: your account is activated for <strong>1 year</strong> after verification (usually within 24 to 48 hours).</p>
  <p class="pricing-note">Access is personal and non-shareable. See the <a href="cgv.html">Terms of sale</a> and the <a href="remboursement.html">refund policy</a> (no refund after activation, except for a technical problem on our side).</p>
</section>
<section class="card" style="padding:22px 26px;max-width:860px;margin-top:18px;line-height:1.7">
  <h2 style="margin-top:0">Payment FAQ</h2>
  <p><strong>Is there a free trial?</strong> No, access is only available with the annual 299 MAD subscription.</p>
  <p><strong>Is renewal automatic?</strong> No. You will be notified before expiry and you renew freely if you wish.</p>
  <p><strong>What happens when it expires?</strong> Generation of new sheets is blocked until renewal.</p>
  <p style="margin-bottom:0">More answers on the <a href="faq.html">FAQ</a> page.</p>
</section>`
      },
      ar: {
        title: "الأسعار — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>الأسعار</h1><span class="count-pill">وصول سنوي</span></div>
<hr class="doc-rule">
<p class="doc-lead">سعر واحد بسيط لتحضير جميع جذاذاتك لمدة سنة كاملة.</p>
<section class="pricing-card">
  <div class="pricing-head">
    <span class="badge badge-accent">Fiches.ma</span>
    <h2>وصول سنوي للأستاذ</h2>
    <p class="pricing-price"><strong>299</strong> <span>درهم / سنة</span></p>
    <p class="muted">بدون تجربة مجانية — يتم تفعيل الوصول يدويًا بعد الدفع.</p>
  </div>
  <ul class="pricing-list">
    <li>توليد غير محدود بصفة معقولة للجذاذات (حصة لمكافحة الاستعمال المفرط: 20 جذاذة في الساعة)</li>
    <li>جميع المستويات: الابتدائي، الإعدادي والثانوي</li>
    <li>جميع مواد المقرر المغربي</li>
    <li>جذاذات بالفرنسية أو العربية أو الإنجليزية أو الإسبانية</li>
    <li>تحميل بصيغة <strong>Word (.docx)</strong> و<strong>PDF</strong> جاهزة للطباعة</li>
    <li>الحفظ والمكتبة والمفضلة والمشاركة عبر رابط</li>
    <li>تصاميم وألوان قابلة للتخصيص</li>
    <li>المراسلة مع المسؤول والإشعارات</li>
  </ul>
  <div class="pricing-cta">
    <a class="btn btn-primary btn-lg" href="mailto:youssefcontact13@gmail.com?subject=Fiches.ma%20-%20%D8%AA%D9%81%D8%B9%D9%8A%D9%84%20%D8%A7%D9%84%D9%88%D8%B5%D9%88%D9%84%20%D8%A7%D9%84%D8%B3%D9%86%D9%88%D9%8A%20299%20%D8%AF%D8%B1%D9%87%D9%85&body=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%0A%0A%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%AA%D9%81%D8%B9%D9%8A%D9%84%20%D8%A7%D9%84%D9%88%D8%B5%D9%88%D9%84%20%D8%A7%D9%84%D8%B3%D9%86%D9%88%D9%8A%20%D9%84%D9%80%20Fiches.ma%20(299%20%D8%AF%D8%B1%D9%87%D9%85%2F%D8%B3%D9%86%D8%A9).%0A%0A%D9%85%D9%86%20%D9%81%D8%B6%D9%84%D9%83%20%D8%A3%D8%B1%D8%B3%D9%84%20%D9%84%D9%8A%20%D8%B7%D8%B1%D9%82%20%D8%A7%D9%84%D8%AF%D9%81%D8%B9.">طلب التفعيل</a>
    <a class="btn btn-secondary btn-lg" href="auth.html?mode=signup">إنشاء حساب</a>
  </div>
  <p class="pricing-note"><strong>الدفع يدوي:</strong> أنشئ حسابك ثم تواصل مع المسؤول على <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> لتصلك طرق الدفع (تحويل بنكي، Cash Plus أو Wafacash). أرسل بعد ذلك إثبات الدفع: يتم تفعيل حسابك لمدة <strong>سنة واحدة</strong> بعد التحقق (عادة خلال 24 إلى 48 ساعة).</p>
  <p class="pricing-note">الوصول شخصي وغير قابل للمشاركة. راجع <a href="cgv.html">شروط البيع</a> و<a href="remboursement.html">سياسة الاسترجاع</a> (لا استرجاع بعد التفعيل، إلا في حالة مشكل تقني من جهتنا).</p>
</section>
<section class="card" style="padding:22px 26px;max-width:860px;margin-top:18px;line-height:1.7">
  <h2 style="margin-top:0">أسئلة شائعة حول الدفع</h2>
  <p><strong>هل توجد تجربة مجانية؟</strong> لا، الوصول متاح فقط بالاشتراك السنوي 299 درهم.</p>
  <p><strong>هل التجديد تلقائي؟</strong> لا. سيتم إشعارك قبل انتهاء الصلاحية ويمكنك التجديد بحرية إن أردت.</p>
  <p><strong>ماذا يحدث عند انتهاء الصلاحية؟</strong> يتم إيقاف توليد الجذاذات الجديدة إلى حين التجديد.</p>
  <p style="margin-bottom:0">المزيد من الأجوبة في صفحة <a href="faq.html">الأسئلة الشائعة</a>.</p>
</section>`
      }
    },

    "faq.html": {
      en: {
        title: "FAQ — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>Frequently asked questions</h1><span class="count-pill">FAQ</span></div>
<hr class="doc-rule">
<p class="doc-lead">Everything you need to know about Fiches.ma: generation, downloads, account and subscription.</p>
<div class="faq-list" style="max-width:860px">
  <details class="faq-item" open><summary>What is Fiches.ma?</summary><p>Fiches.ma (by Ousstadi.com) is an online tool for teachers in Morocco that generates structured joudadas (lesson plans) for primary, middle and high school, based on the level, subject and lesson of your choice.</p></details>
  <details class="faq-item"><summary>How do I create a joudada?</summary><p>Create an account, sign in, open "Generator", choose the level, subject, language and enter the lesson title, duration and optionally the material or instructions. Click "Generate the plan": the result appears full screen and can be saved, edited or downloaded.</p></details>
  <details class="faq-item"><summary>In which languages can sheets be generated?</summary><p>Sheets can be generated in French, Arabic, English or Spanish. By default the language is detected automatically from the subject and text entered (e.g. Arabic for the Arabic subject, English for English). The site interface is available in French, Arabic and English.</p></details>
  <details class="faq-item"><summary>How do I download my sheet in Word or PDF?</summary><p>On a sheet page, open the "Actions" button at the top right then choose "Download Word" or "Download PDF". On mobile, a window offers to download, share or open the file. The Word file is .docx A4 portrait ready to print; the PDF is laid out without splitting tables.</p></details>
  <details class="faq-item"><summary>Is Fiches.ma free?</summary><p>No. Access to the generator is paid: <strong>299 MAD per year</strong>, with no free trial. Creating an account and browsing the library are free, but generating new sheets requires an activated account.</p></details>
  <details class="faq-item"><summary>How do I activate my account after payment?</summary><p>Payment is manual: contact the administrator at <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> to receive the instructions (bank transfer, Cash Plus or Wafacash). After verifying your proof of payment, your account is activated for 1 year, usually within 24 to 48 hours. See the <a href="tarifs.html">Pricing</a> page.</p></details>
  <details class="faq-item"><summary>Is renewal automatic?</summary><p>No, there is no automatic debit. You will be notified before your access expires and you can renew freely for another year.</p></details>
  <details class="faq-item"><summary>What happens when my subscription expires?</summary><p>On the expiry date, generation of new sheets is disabled until renewal. Your saved sheets remain available in your account.</p></details>
  <details class="faq-item"><summary>Can I get a refund?</summary><p>No refund is granted once the account is activated, except in case of a technical problem on Fiches.ma's side preventing access to the service (or double payment / error). See the <a href="remboursement.html">refund policy</a>.</p></details>
  <details class="faq-item"><summary>Are my sheets private?</summary><p>Yes, by default your sheets are private and visible only to you. You can choose to share a sheet via a secure link or publish it in the public library.</p></details>
  <details class="faq-item"><summary>How does sheet sharing work?</summary><p>On a sheet that belongs to you, open "Actions" → "Share". A link and a QR code are generated; anyone with the link can view the sheet. You can revoke sharing at any time.</p></details>
  <details class="faq-item"><summary>Is AI-generated content always accurate?</summary><p>No. Sheets are written automatically and may contain errors or approximations. Teachers must always review, check and adapt the sheet before using it in class, especially for Islamic education and sensitive content.</p></details>
  <details class="faq-item"><summary>I forgot my password, what should I do?</summary><p>On the login page, click "Forgot password?", enter your email: you will receive a link to choose a new password. It must contain at least 6 characters, with a letter, a number and a special character (e.g. . ! @ #).</p></details>
  <details class="faq-item"><summary>Can I use Fiches.ma on my phone?</summary><p>Yes, the site is mobile-friendly and can be installed as an app (PWA) from the browser. Word and PDF downloads also work on smartphones.</p></details>
  <details class="faq-item"><summary>How do I delete my account or data?</summary><p>Send an email to <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> from your account email address. Deletion is carried out as soon as possible. See the <a href="confidentialite.html">privacy policy</a>.</p></details>
  <details class="faq-item"><summary>Is there a generation limit?</summary><p>An anti-abuse quota of 20 sheets per hour per user applies to guarantee quality and availability of the service for everyone.</p></details>
</div>
<p style="margin-top:18px">Can't find your answer? <a href="contact.html">Contact us</a>.</p>`
      },
      ar: {
        title: "الأسئلة الشائعة — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>الأسئلة الشائعة</h1><span class="count-pill">الأسئلة الشائعة</span></div>
<hr class="doc-rule">
<p class="doc-lead">كل ما تحتاج معرفته عن Fiches.ma: التوليد، التحميل، الحساب والاشتراك.</p>
<div class="faq-list" style="max-width:860px">
  <details class="faq-item" open><summary>ما هو Fiches.ma؟</summary><p>Fiches.ma (من Ousstadi.com) أداة عبر الإنترنت للأساتذة في المغرب تولّد جذاذات تربوية منظمة للابتدائي والإعدادي والثانوي، انطلاقًا من المستوى والمادة والدرس الذي تختاره.</p></details>
  <details class="faq-item"><summary>كيف أنشئ جذاذة؟</summary><p>أنشئ حسابًا، سجّل الدخول، افتح «مولّد الجذاذة»، اختر المستوى والمادة واللغة وأدخل عنوان الدرس والمدة والوسائل أو الملاحظات إن وُجدت. اضغط «توليد الجذاذة»: تظهر النتيجة بملء الشاشة ويمكن حفظها أو تعديلها أو تحميلها.</p></details>
  <details class="faq-item"><summary>بأي لغات يمكن توليد الجذاذات؟</summary><p>يمكن توليد الجذاذات بالفرنسية أو العربية أو الإنجليزية أو الإسبانية. تُكتشف اللغة تلقائيًا حسب المادة والنص المُدخل (مثل العربية لمادة العربية والإنجليزية للإنجليزية). واجهة الموقع متوفرة بالفرنسية والعربية والإنجليزية.</p></details>
  <details class="faq-item"><summary>كيف أحمّل الجذاذة بصيغة Word أو PDF؟</summary><p>في صفحة الجذاذة، افتح زر «إجراءات» أعلى اليمين ثم اختر «تحميل Word» أو «تحميل PDF». على الهاتف تظهر نافذة لتحميل الملف أو مشاركته أو فتحه. ملف Word بصيغة .docx بحجم A4 عمودي جاهز للطباعة؛ وملف PDF مُنسّق دون قطع الجداول.</p></details>
  <details class="faq-item"><summary>هل Fiches.ma مجاني؟</summary><p>لا. الوصول إلى المولّد مدفوع: <strong>299 درهمًا في السنة</strong>، بدون تجربة مجانية. إنشاء الحساب وتصفح المكتبة مجانيان، لكن توليد جذاذات جديدة يتطلب حسابًا مُفعّلًا.</p></details>
  <details class="faq-item"><summary>كيف أفعّل حسابي بعد الدفع؟</summary><p>الدفع يدوي: تواصل مع المسؤول على <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> للحصول على طرق الدفع (تحويل بنكي، Cash Plus أو Wafacash). بعد التحقق من إثبات الدفع يتم تفعيل حسابك لمدة سنة واحدة، عادة خلال 24 إلى 48 ساعة. راجع صفحة <a href="tarifs.html">الأسعار</a>.</p></details>
  <details class="faq-item"><summary>هل التجديد تلقائي؟</summary><p>لا، لا يوجد خصم تلقائي. سيتم إشعارك قبل انتهاء صلاحية وصولك ويمكنك التجديد بحرية لسنة أخرى.</p></details>
  <details class="faq-item"><summary>ماذا يحدث عند انتهاء الاشتراك؟</summary><p>في تاريخ انتهاء الصلاحية يتم إيقاف توليد الجذاذات الجديدة إلى حين التجديد. تبقى جذاذاتك المحفوظة متاحة في حسابك.</p></details>
  <details class="faq-item"><summary>هل يمكنني استرجاع المبلغ؟</summary><p>لا يُمنح أي استرجاع بعد تفعيل الحساب، إلا في حالة مشكل تقني من جهة Fiches.ma يمنع الوصول إلى الخدمة (أو دفع مزدوج أو خطأ). راجع <a href="remboursement.html">سياسة الاسترجاع</a>.</p></details>
  <details class="faq-item"><summary>هل جذاذاتي خاصة؟</summary><p>نعم، جذاذاتك خاصة افتراضيًا ولا يراها إلا أنت. يمكنك اختيار مشاركتها عبر رابط آمن أو نشرها في المكتبة العامة.</p></details>
  <details class="faq-item"><summary>كيف تعمل مشاركة الجذاذة؟</summary><p>في جذاذة تملكها، افتح «إجراءات» ← «مشاركة». يتم إنشاء رابط ورمز QR؛ يمكن لأي شخص يملك الرابط الاطلاع على الجذاذة. يمكنك إلغاء المشاركة في أي وقت.</p></details>
  <details class="faq-item"><summary>هل المحتوى المُولّد بالذكاء الاصطناعي دقيق دائمًا؟</summary><p>لا. تُكتب الجذاذات تلقائيًا وقد تحتوي على أخطاء أو تقريبات. يجب على الأستاذ دائمًا مراجعة الجذاذة والتحقق منها وتكييفها قبل استعمالها في القسم، خاصة في التربية الإسلامية والمحتويات الحساسة.</p></details>
  <details class="faq-item"><summary>نسيت كلمة المرور، ماذا أفعل؟</summary><p>في صفحة تسجيل الدخول اضغط «نسيت كلمة المرور؟» وأدخل بريدك الإلكتروني: ستصلك رسالة بها رابط لاختيار كلمة مرور جديدة. يجب أن تتكون من 6 أحرف على الأقل مع حرف ورقم ورمز خاص (مثل . ! @ #).</p></details>
  <details class="faq-item"><summary>هل يمكنني استعمال Fiches.ma على الهاتف؟</summary><p>نعم، الموقع متوافق مع الهاتف ويمكن تثبيته كتطبيق (PWA) من المتصفح. تحميل Word وPDF يعمل أيضًا على الهواتف الذكية.</p></details>
  <details class="faq-item"><summary>كيف أحذف حسابي أو بياناتي؟</summary><p>أرسل بريدًا إلكترونيًا إلى <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> من عنوان بريد حسابك. يتم الحذف في أقرب وقت. راجع <a href="confidentialite.html">سياسة الخصوصية</a>.</p></details>
  <details class="faq-item"><summary>هل توجد حدود للتوليد؟</summary><p>تُطبّق حصة لمكافحة الاستعمال المفرط: 20 جذاذة في الساعة لكل مستخدم، لضمان جودة الخدمة وتوفرها للجميع.</p></details>
</div>
<p style="margin-top:18px">لم تجد جوابك؟ <a href="contact.html">اتصل بنا</a>.</p>`
      }
    },

    "a-propos.html": {
      en: {
        title: "About — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>About</h1><span class="count-pill">Ousstadi.com</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>Fiches.ma</strong> is a Moroccan project born from a simple observation: preparing joudadas (lesson plans) every day takes a lot of time for teachers, especially when adapting to the level, subject and official curriculum.</p>
  <p>With <strong>Ousstadi.com</strong>, our goal is to put artificial intelligence at the service of primary, middle and high school teachers: describe a lesson in a few words and get a structured sheet, ready to be reviewed, edited, printed or downloaded in Word and PDF.</p>
  <p>We believe in AI that is useful but always under the teacher's control: every generated sheet must be reviewed and adapted before class. Fiches.ma is designed to be simple, fast, accessible on phone and computer, and respectful of personal data.</p>
  <p>The project is published by a self-employed entrepreneur based in <strong>Agadir, Morocco</strong>. We continuously improve the platform thanks to teachers' feedback: feel free to write to us to suggest an idea, report a bug or request a feature.</p>
  <h2>Our commitments</h2>
  <ul>
    <li>Sheets adapted to the Moroccan curriculum, from primary to high school.</li>
    <li>Clean Word and PDF exports ready to print.</li>
    <li>Respect for your data and your private sheets.</li>
    <li>A clear and transparent price: 299 MAD per year, with no hidden subscription.</li>
  </ul>
  <p style="margin-top:20px">A question or suggestion? <a href="contact.html">Contact us</a> or write to <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a>.</p>
</article>`
      },
      ar: {
        title: "حول الموقع — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>حول الموقع</h1><span class="count-pill">Ousstadi.com</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>Fiches.ma</strong> مشروع مغربي وُلد من ملاحظة بسيطة: إعداد الجذاذات التربوية يوميًا يستهلك وقتًا كبيرًا من الأساتذة، خاصة عند التكييف مع المستوى والمادة والمقرر الرسمي.</p>
  <p>مع <strong>Ousstadi.com</strong>، هدفنا وضع الذكاء الاصطناعي في خدمة أساتذة الابتدائي والإعدادي والثانوي: تصف الدرس بكلمات قليلة فتحصل على جذاذة منظمة، جاهزة للمراجعة والتعديل والطباعة والتحميل بصيغة Word وPDF.</p>
  <p>نؤمن بذكاء اصطناعي مفيد لكن يبقى دائمًا تحت تحكم الأستاذ: يجب مراجعة كل جذاذة مُولّدة وتكييفها قبل الدرس. Fiches.ma مصمم ليكون بسيطًا وسريعًا ومتاحًا على الهاتف والحاسوب، مع احترام البيانات الشخصية.</p>
  <p>يُنشر المشروع من طرف مقاول ذاتي مقيم في <strong>أكادير، المغرب</strong>. نطوّر المنصة باستمرار بفضل ملاحظات الأساتذة: لا تتردد في مراسلتنا لاقتراح فكرة أو الإبلاغ عن مشكل أو طلب ميزة جديدة.</p>
  <h2>التزاماتنا</h2>
  <ul>
    <li>جذاذات متكيفة مع المقرر المغربي من الابتدائي إلى الثانوي.</li>
    <li>تصدير Word وPDF نظيف وجاهز للطباعة.</li>
    <li>احترام بياناتك وجذاذاتك الخاصة.</li>
    <li>سعر واضح وشفاف: 299 درهمًا في السنة، بدون اشتراك خفي.</li>
  </ul>
  <p style="margin-top:20px">سؤال أو اقتراح؟ <a href="contact.html">اتصل بنا</a> أو اكتب إلى <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a>.</p>
</article>`
      }
    },

    "contact.html": {
      en: {
        title: "Contact — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>Contact</h1><span class="count-pill">Support</span></div>
<hr class="doc-rule">
<div class="card" style="padding:26px;max-width:760px">
  <p>A question, a bug, a suggestion or a request to delete your account? Write to us:</p>
  <p style="font-size:1.1rem"><strong>Email:</strong> <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a></p>
  <p><strong>Project:</strong> Fiches.ma — by Ousstadi.com, Morocco.</p>
  <p style="margin-top:18px">
    <a class="btn btn-primary" href="mailto:youssefcontact13@gmail.com?subject=Contact%20Fiches.ma&body=Hello%2C%0A%0A">Send an email</a>
    <a class="btn btn-secondary" href="faq.html">FAQ</a>
    <a class="btn btn-secondary" href="tarifs.html">Pricing</a>
    <a class="btn btn-secondary" href="cgu.html">Terms of use</a>
    <a class="btn btn-secondary" href="cgv.html">Terms of sale</a>
    <a class="btn btn-secondary" href="mentions-legales.html">Legal notice</a>
    <a class="btn btn-secondary" href="remboursement.html">Refund policy</a>
    <a class="btn btn-secondary" href="confidentialite.html">Privacy</a>
  </p>
</div>`
      },
      ar: {
        title: "اتصل بنا — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>اتصل بنا</h1><span class="count-pill">الدعم</span></div>
<hr class="doc-rule">
<div class="card" style="padding:26px;max-width:760px">
  <p>سؤال، مشكل، اقتراح أو طلب حذف الحساب؟ راسلنا:</p>
  <p style="font-size:1.1rem"><strong>البريد الإلكتروني:</strong> <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a></p>
  <p><strong>المشروع:</strong> Fiches.ma — من Ousstadi.com، المغرب.</p>
  <p style="margin-top:18px">
    <a class="btn btn-primary" href="mailto:youssefcontact13@gmail.com?subject=Fiches.ma%20-%20%D8%A7%D8%AA%D8%B5%D8%A7%D9%84&body=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%0A%0A">إرسال بريد إلكتروني</a>
    <a class="btn btn-secondary" href="faq.html">الأسئلة الشائعة</a>
    <a class="btn btn-secondary" href="tarifs.html">الأسعار</a>
    <a class="btn btn-secondary" href="cgu.html">شروط الاستخدام</a>
    <a class="btn btn-secondary" href="cgv.html">شروط البيع</a>
    <a class="btn btn-secondary" href="mentions-legales.html">المعلومات القانونية</a>
    <a class="btn btn-secondary" href="remboursement.html">سياسة الاسترجاع</a>
    <a class="btn btn-secondary" href="confidentialite.html">الخصوصية</a>
  </p>
</div>`
      }
    },

    "cgu.html": {
      en: {
        title: "Terms of use — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>Terms of use</h1><span class="count-pill">ToU</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>Last updated:</strong> December 2026</p>
  <h2>1. Purpose of the service</h2>
  <p>Fiches.ma (by Ousstadi.com) is an online tool that helps teachers in Morocco prepare joudadas (lesson plans) for primary, middle and high school. The service allows generating, saving, organising, printing and downloading sheets.</p>
  <h2>2. User account</h2>
  <p>Generating sheets is reserved to people with an account. You are responsible for the confidentiality of your credentials and for the activity carried out from your account. The information provided (name, email, school) must be accurate. Your password must contain at least 6 characters, including a letter, a number and a special character.</p>
  <h2>3. AI-generated content</h2>
  <p>Sheets are written automatically using an artificial intelligence model (DeepSeek). Despite our quality efforts, generated content may contain errors or approximations. <strong>The teacher remains responsible for reviewing, checking and adapting each sheet</strong> before using it in class, especially for Islamic education and sensitive content.</p>
  <h2>4. Authorised use</h2>
  <p>The service is intended for personal or professional educational use. It is forbidden to use Fiches.ma to generate or distribute illegal, hateful, discriminatory, dangerous content or content contrary to Moroccan school curricula, or to attempt to bypass usage limits.</p>
  <h2>5. Paid access, duration and availability</h2>
  <p>Generating sheets requires an activated account. Annual access is offered at <strong>299 MAD per year</strong>, with no free trial, activated manually after payment (see the <a href="cgv.html">terms of sale</a> and the <a href="tarifs.html">Pricing</a> page). Access is granted for 1 year from activation and is automatically blocked at expiry. The service is provided "as is", without guarantee of continuous availability. An anti-abuse quota of generations per hour applies (20 sheets/hour per user). The administrator may suspend or close an account in case of abuse.</p>
  <h2>6. Ownership</h2>
  <p>The sheets you create belong to you. The name, logo and interface of Fiches.ma / Ousstadi.com remain the property of their creator.</p>
  <h2>7. Refunds</h2>
  <p>No refund is granted once the account is activated, except for a technical problem attributable to Fiches.ma. See the <a href="remboursement.html">refund policy</a>.</p>
  <h2>8. Contact</h2>
  <p>For any question: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> or via the <a href="contact.html">Contact</a> page. See also the <a href="mentions-legales.html">legal notice</a> and the <a href="confidentialite.html">privacy policy</a>.</p>
</article>`
      },
      ar: {
        title: "شروط الاستخدام — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>شروط الاستخدام</h1><span class="count-pill">شروط الاستخدام</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>آخر تحديث:</strong> ديسمبر 2026</p>
  <h2>1. موضوع الخدمة</h2>
  <p>Fiches.ma (من Ousstadi.com) أداة عبر الإنترنت تساعد الأساتذة في المغرب على إعداد الجذاذات التربوية للابتدائي والإعدادي والثانوي. تتيح الخدمة توليد الجذاذات وحفظها وتنظيمها وطباعتها وتحميلها.</p>
  <h2>2. حساب المستخدم</h2>
  <p>توليد الجذاذات مخصص للأشخاص الذين يملكون حسابًا. أنت مسؤول عن سرية بيانات الدخول وعن النشاط الذي يتم من خلال حسابك. يجب أن تكون المعلومات المقدمة (الاسم، البريد الإلكتروني، المؤسسة) صحيحة. يجب أن تتكون كلمة المرور من 6 أحرف على الأقل، بما فيها حرف ورقم ورمز خاص.</p>
  <h2>3. المحتوى المُولّد بالذكاء الاصطناعي</h2>
  <p>تُكتب الجذاذات تلقائيًا باستخدام نموذج ذكاء اصطناعي (DeepSeek). رغم جهودنا في الجودة، قد يحتوي المحتوى المُولّد على أخطاء أو تقريبات. <strong>يبقى الأستاذ مسؤولًا عن مراجعة كل جذاذة والتحقق منها وتكييفها</strong> قبل استعمالها في القسم، خاصة في التربية الإسلامية والمحتويات الحساسة.</p>
  <h2>4. الاستعمال المسموح</h2>
  <p>الخدمة مخصصة للاستعمال التربوي الشخصي أو المهني. يُمنع استعمال Fiches.ma لتوليد أو نشر محتويات غير قانونية أو كراهية أو تمييزية أو خطيرة أو مخالفة للمقررات المدرسية المغربية، أو محاولة تجاوز حدود الاستعمال.</p>
  <h2>5. الوصول المدفوع والمدة والتوفر</h2>
  <p>يتطلب توليد الجذاذات حسابًا مُفعّلًا. يُعرض الوصول السنوي بسعر <strong>299 درهمًا في السنة</strong>، بدون تجربة مجانية، ويُفعّل يدويًا بعد الدفع (راجع <a href="cgv.html">شروط البيع</a> وصفحة <a href="tarifs.html">الأسعار</a>). يُمنح الوصول لمدة سنة واحدة من تاريخ التفعيل ويُوقف تلقائيًا عند انتهاء الصلاحية. تُقدّم الخدمة «كما هي» دون ضمان التوفر المستمر. تُطبّق حصة لمكافحة الاستعمال المفرط (20 جذاذة في الساعة لكل مستخدم). يمكن للمسؤول تعليق أو إغلاق حساب في حالة الاستعمال المسيء.</p>
  <h2>6. الملكية</h2>
  <p>الجذاذات التي تنشئها تخصك. يبقى اسم وlogo وواجهة Fiches.ma / Ousstadi.com ملكًا لصاحبها.</p>
  <h2>7. الاسترجاع</h2>
  <p>لا يُمنح أي استرجاع بعد تفعيل الحساب، إلا في حالة مشكل تقني من جهة Fiches.ma. راجع <a href="remboursement.html">سياسة الاسترجاع</a>.</p>
  <h2>8. الاتصال</h2>
  <p>لأي سؤال: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> أو عبر صفحة <a href="contact.html">اتصل بنا</a>. راجع أيضًا <a href="mentions-legales.html">المعلومات القانونية</a> و<a href="confidentialite.html">سياسة الخصوصية</a>.</p>
</article>`
      }
    },

    "cgv.html": {
      en: {
        title: "Terms of sale — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>Terms of sale</h1><span class="count-pill">ToS</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>Last updated:</strong> December 2026</p>
  <h2>1. Purpose</h2>
  <p>These terms of sale govern paid access to the <strong>Fiches.ma</strong> service (by Ousstadi.com), published by a self-employed entrepreneur based in Agadir, Morocco. They complement the <a href="cgu.html">terms of use</a>.</p>
  <h2>2. Price and plan</h2>
  <ul>
    <li><strong>Price:</strong> 299 MAD per year, for annual access to the joudada generator.</li>
    <li><strong>Free trial:</strong> no free trial is offered.</li>
    <li><strong>Included:</strong> generating lesson sheets, saving, library, Word and PDF export, sharing, notifications and account area.</li>
    <li>The price is shown on the <a href="tarifs.html">Pricing</a> page. Any price change applies only to new purchases and future renewals.</li>
  </ul>
  <h2>3. Order and payment</h2>
  <p>Payment is made <strong>manually</strong> according to the instructions communicated by the administrator by email (<a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a>): bank transfer, Cash Plus / Wafacash or any other indicated method. The user sends the proof of payment; the administrator verifies and activates the account.</p>
  <p>Activation is performed manually after receipt and verification of payment, usually within 24 to 48 hours. No automatic debit is set up: renewal depends on a new voluntary payment.</p>
  <h2>4. Duration and expiry</h2>
  <ul>
    <li>Access is granted for <strong>1 year</strong> from the activation date by the administrator.</li>
    <li>On the expiry date, generation of new sheets is automatically disabled until renewal.</li>
    <li>Saved sheets remain accessible according to available features; the administrator may send a reminder before expiry.</li>
  </ul>
  <h2>5. User account</h2>
  <p>Paid access is strictly personal: sharing, reselling or making the account available to a third party is prohibited. The user undertakes to provide accurate information and keep their password confidential. Any breach may lead to account suspension without refund.</p>
  <h2>6. AI-generated content</h2>
  <p>Sheets are written automatically by an artificial intelligence model. They may contain errors or approximations. The teacher remains responsible for reviewing, checking and adapting each sheet before using it in class. The service is provided "as is", without guarantee of pedagogical accuracy.</p>
  <h2>7. Withdrawal and refund</h2>
  <p>As digital content is provided immediately after activation, <strong>no refund is granted once the account is activated</strong>, except in case of a technical problem attributable to Fiches.ma preventing access to the service. Detailed terms are in the <a href="remboursement.html">refund policy</a>.</p>
  <h2>8. Availability and liability</h2>
  <p>Fiches.ma does everything possible to ensure service availability, without guarantee of continuous operation (maintenance, host or AI failures, force majeure). The publisher's liability is limited to the amount paid for the current annual access.</p>
  <h2>9. Personal data</h2>
  <p>Data processing is described in the <a href="confidentialite.html">privacy policy</a>. The user may request deletion of their account by email.</p>
  <h2>10. Governing law and disputes</h2>
  <p>These terms of sale are governed by Moroccan law. In case of dispute, an amicable solution will be sought first by email; failing that, the competent courts of Agadir shall have jurisdiction.</p>
  <h2>11. Contact</h2>
  <p>For any question about an order, payment or refund: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a>.</p>
  <p style="margin-top:20px">See also: <a href="tarifs.html">Pricing</a> · <a href="remboursement.html">Refunds</a> · <a href="mentions-legales.html">Legal notice</a></p>
</article>`
      },
      ar: {
        title: "شروط البيع — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>شروط البيع</h1><span class="count-pill">شروط البيع</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>آخر تحديث:</strong> ديسمبر 2026</p>
  <h2>1. الموضوع</h2>
  <p>تنظّم شروط البيع هذه الوصول المدفوع إلى خدمة <strong>Fiches.ma</strong> (من Ousstadi.com)، التي ينشرها مقاول ذاتي مقيم في أكادير، المغرب. وهي تكمل <a href="cgu.html">شروط الاستخدام</a>.</p>
  <h2>2. السعر والصيغة</h2>
  <ul>
    <li><strong>السعر:</strong> 299 درهمًا في السنة، مقابل وصول سنوي إلى مولّد الجذاذات.</li>
    <li><strong>التجربة المجانية:</strong> لا توجد تجربة مجانية.</li>
    <li><strong>المشمول:</strong> توليد الجذاذات، الحفظ، المكتبة، تصدير Word وPDF، المشاركة، الإشعارات وفضاء الحساب.</li>
    <li>يُعرض السعر في صفحة <a href="tarifs.html">الأسعار</a>. أي تغيير في السعر يخص فقط المشتريات الجديدة والتجديدات المستقبلية.</li>
  </ul>
  <h2>3. الطلب والدفع</h2>
  <p>يتم الدفع <strong>يدويًا</strong> حسب الطرق التي يبلغها المسؤول عبر البريد الإلكتروني (<a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a>): تحويل بنكي، Cash Plus / Wafacash أو أي وسيلة أخرى محددة. يرسل المستخدم إثبات الدفع؛ يتحقق المسؤول ثم يفعّل الحساب.</p>
  <p>يتم التفعيل يدويًا بعد استلام الدفع والتحقق منه، عادة خلال 24 إلى 48 ساعة. لا يوجد خصم تلقائي: يتوقف التجديد على دفع إرادي جديد.</p>
  <h2>4. المدة وانتهاء الصلاحية</h2>
  <ul>
    <li>يُمنح الوصول لمدة <strong>سنة واحدة</strong> من تاريخ التفعيل من طرف المسؤول.</li>
    <li>في تاريخ انتهاء الصلاحية يتم إيقاف توليد الجذاذات الجديدة تلقائيًا إلى حين التجديد.</li>
    <li>تبقى الجذاذات المحفوظة متاحة حسب الميزات المتوفرة؛ ويمكن للمسؤول إرسال تذكير قبل انتهاء الصلاحية.</li>
  </ul>
  <h2>5. حساب المستخدم</h2>
  <p>الوصول المدفوع شخصي للغاية: يُمنع مشاركة الحساب أو إعادة بيعه أو إتاحته لطرف ثالث. يلتزم المستخدم بتقديم معلومات صحيحة والحفاظ على سرية كلمة المرور. أي إخلال قد يؤدي إلى تعليق الحساب دون استرجاع.</p>
  <h2>6. المحتوى المُولّد بالذكاء الاصطناعي</h2>
  <p>تُكتب الجذاذات تلقائيًا بواسطة نموذج ذكاء اصطناعي. قد تحتوي على أخطاء أو تقريبات. يبقى الأستاذ مسؤولًا عن مراجعة كل جذاذة والتحقق منها وتكييفها قبل استعمالها في القسم. تُقدّم الخدمة «كما هي» دون ضمان الدقة التربوية.</p>
  <h2>7. حق التراجع والاسترجاع</h2>
  <p>بما أن المحتوى الرقمي يُقدّم فورًا بعد التفعيل، <strong>لا يُمنح أي استرجاع بعد تفعيل الحساب</strong>، إلا في حالة مشكل تقني من جهة Fiches.ma يمنع الوصول إلى الخدمة. تجد التفاصيل في <a href="remboursement.html">سياسة الاسترجاع</a>.</p>
  <h2>8. التوفر والمسؤولية</h2>
  <p>تبذل Fiches.ma كل ما في وسعها لضمان توفر الخدمة، دون ضمان استمرارية التشغيل (صيانة، أعطال المستضيف أو الذكاء الاصطناعي، قوة قاهرة). مسؤولية الناشر محدودة بالمبلغ المدفوع للوصول السنوي الجاري.</p>
  <h2>9. البيانات الشخصية</h2>
  <p>تم وصف معالجة البيانات في <a href="confidentialite.html">سياسة الخصوصية</a>. يمكن للمستخدم طلب حذف حسابه عبر البريد الإلكتروني.</p>
  <h2>10. القانون المطبق والنزاعات</h2>
  <p>تخضع شروط البيع هذه للقانون المغربي. في حالة نزاع، يُسعى أولًا إلى حل ودي عبر البريد الإلكتروني؛ وإلا تختص محاكم أكادير المختصة.</p>
  <h2>11. الاتصال</h2>
  <p>لأي سؤال حول طلب أو دفع أو استرجاع: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a>.</p>
  <p style="margin-top:20px">راجع أيضًا: <a href="tarifs.html">الأسعار</a> · <a href="remboursement.html">الاسترجاع</a> · <a href="mentions-legales.html">المعلومات القانونية</a></p>
</article>`
      }
    },

    "remboursement.html": {
      en: {
        title: "Refund policy — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>Refund policy</h1><span class="count-pill">Refunds</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>Last updated:</strong> December 2026</p>
  <h2>1. General principle</h2>
  <p>Fiches.ma is a digital service with annual access (299 MAD/year) activated manually after payment. Once the account is activated, <strong>no refund is granted</strong>, except in case of a <strong>technical problem attributable to Fiches.ma</strong> preventing normal access to or use of the service.</p>
  <h2>2. Cases where refunds are accepted</h2>
  <ul>
    <li>Payment was received but the account was not activated and the issue is not resolved after verification.</li>
    <li>A technical problem durably prevents use of the service (generation, login, export) and cannot be fixed within a reasonable time.</li>
    <li>A duplicate payment or amount error was made for the same account.</li>
  </ul>
  <h2>3. Cases where refunds are refused</h2>
  <ul>
    <li>Change of mind after account activation.</li>
    <li>AI-generated content does not meet pedagogical expectations (the teacher can regenerate or edit the sheet).</li>
    <li>Non-use of the service during the annual period.</li>
    <li>Sharing or attempted sharing of the account, abuse, illegal content or breach of the <a href="cgu.html">ToU</a> / <a href="cgv.html">ToS</a>.</li>
  </ul>
  <h2>4. How to request a refund</h2>
  <ol>
    <li>Send an email to <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> with the subject "Refund request".</li>
    <li>Include your account email, payment date and amount, payment method used and a description of the issue (screenshots if possible).</li>
    <li>The request must be sent within <strong>7 days</strong> of activation or of noticing the problem.</li>
  </ol>
  <h2>5. Processing and delay</h2>
  <p>Each request is reviewed within 48 working hours. If accepted, the refund is made by the same method as the initial payment (bank transfer, Cash Plus / Wafacash or other), within a maximum of 14 working days. The account is then deactivated.</p>
  <h2>6. Contact</h2>
  <p>For any question: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> — Fiches.ma by Ousstadi.com, Agadir, Morocco.</p>
  <p style="margin-top:20px">See also: <a href="cgv.html">Terms of sale</a> · <a href="tarifs.html">Pricing</a> · <a href="mentions-legales.html">Legal notice</a></p>
</article>`
      },
      ar: {
        title: "سياسة الاسترجاع — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>سياسة الاسترجاع</h1><span class="count-pill">الاسترجاع</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>آخر تحديث:</strong> ديسمبر 2026</p>
  <h2>1. المبدأ العام</h2>
  <p>Fiches.ma خدمة رقمية بوصول سنوي (299 درهمًا/سنة) يتم تفعيلها يدويًا بعد الدفع. بعد تفعيل الحساب، <strong>لا يُمنح أي استرجاع</strong>، إلا في حالة <strong>مشكل تقني من جهة Fiches.ma</strong> يمنع الوصول العادي إلى الخدمة أو استعمالها.</p>
  <h2>2. حالات قبول الاسترجاع</h2>
  <ul>
    <li>تم استلام الدفع لكن الحساب لم يُفعّل ولم يُحلّ المشكل بعد التحقق.</li>
    <li>مشكل تقني يمنع بشكل مستمر استعمال الخدمة (التوليد، تسجيل الدخول، التصدير) ولا يمكن إصلاحه في أجل معقول.</li>
    <li>تم أداء دفعة مزدوجة أو خطأ في المبلغ لنفس الحساب.</li>
  </ul>
  <h2>3. حالات رفض الاسترجاع</h2>
  <ul>
    <li>تغيير الرأي بعد تفعيل الحساب.</li>
    <li>المحتوى المُولّد بالذكاء الاصطناعي لا يطابق التوقعات التربوية (يمكن للأستاذ إعادة التوليد أو تعديل الجذاذة).</li>
    <li>عدم استعمال الخدمة خلال السنة.</li>
    <li>مشاركة الحساب أو محاولة مشاركته، الاستعمال المسيء، محتوى غير قانوني أو الإخلال بـ <a href="cgu.html">شروط الاستخدام</a> / <a href="cgv.html">شروط البيع</a>.</li>
  </ul>
  <h2>4. كيفية طلب الاسترجاع</h2>
  <ol>
    <li>أرسل بريدًا إلكترونيًا إلى <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> بعنوان «طلب استرجاع».</li>
    <li>اذكر بريد حسابك وتاريخ ومبلغ الدفع ووسيلة الدفع ووصف المشكل (صور إن أمكن).</li>
    <li>يجب إرسال الطلب خلال <strong>7 أيام</strong> من التفعيل أو من ملاحظة المشكل.</li>
  </ol>
  <h2>5. المعالجة والأجل</h2>
  <p>تتم دراسة كل طلب خلال 48 ساعة عمل. إذا تم قبوله، يُنفّذ الاسترجاع بنفس وسيلة الدفع الأصلية (تحويل بنكي، Cash Plus / Wafacash أو غيرها)، خلال 14 يوم عمل كحد أقصى. يتم بعد ذلك تعطيل الحساب.</p>
  <h2>6. الاتصال</h2>
  <p>لأي سؤال: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> — Fiches.ma من Ousstadi.com، أكادير، المغرب.</p>
  <p style="margin-top:20px">راجع أيضًا: <a href="cgv.html">شروط البيع</a> · <a href="tarifs.html">الأسعار</a> · <a href="mentions-legales.html">المعلومات القانونية</a></p>
</article>`
      }
    },

    "mentions-legales.html": {
      en: {
        title: "Legal notice — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>Legal notice</h1><span class="count-pill">Legal information</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>Last updated:</strong> December 2026</p>
  <h2>1. Site publisher</h2>
  <p><strong>Fiches.ma</strong> (by Ousstadi.com) is an online service designed and published by a <strong>self-employed entrepreneur</strong> based in <strong>Agadir, Morocco</strong>.</p>
  <ul>
    <li><strong>Publication manager:</strong> the operator of Fiches.ma / Ousstadi.com</li>
    <li><strong>Address:</strong> Agadir, Morocco</li>
    <li><strong>Contact:</strong> <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a></li>
  </ul>
  <p>Company identifiers (ICE / trade register) will be added to this page as soon as they are obtained.</p>
  <h2>2. Purpose of the site</h2>
  <p>Fiches.ma is an educational platform that helps teachers in Morocco prepare, save, organise, print and download joudadas (lesson plans) for primary, middle and high school, using an artificial intelligence model.</p>
  <h2>3. Hosting and technical providers</h2>
  <ul>
    <li><strong>Site pages:</strong> GitHub Pages (GitHub, Inc.)</li>
    <li><strong>Database, accounts and server functions:</strong> Supabase (eu-west-1 region, Ireland)</li>
    <li><strong>Sending emails (password reset, notifications):</strong> Brevo</li>
    <li><strong>Anti-bot protection on sign-up:</strong> Cloudflare Turnstile</li>
    <li><strong>Generation of sheet content:</strong> DeepSeek</li>
  </ul>
  <h2>4. Intellectual property</h2>
  <p>The Fiches.ma name, logo, interface, texts and graphic elements of the site are the property of their publisher, unless otherwise stated. Lesson sheets generated by users belong to them; the publisher reserves the right to use sheets published in the public library only with their author's consent via the sharing feature.</p>
  <h2>5. Liability</h2>
  <p>Sheets are generated automatically by artificial intelligence and may contain errors or approximations. The teacher remains responsible for reviewing, checking and adapting each sheet before using it in class. The publisher cannot be held liable for damage resulting from the use of unverified content.</p>
  <h2>6. External links</h2>
  <p>The site may contain links to third-party services (for example payment or sharing tools). The publisher is not responsible for the content or practices of these services.</p>
  <h2>7. Governing law</h2>
  <p>This legal notice is governed by Moroccan law. In case of dispute, the competent courts of Agadir shall have jurisdiction, subject to consumer rights.</p>
  <p style="margin-top:20px">See also: <a href="cgu.html">Terms of use</a> · <a href="cgv.html">Terms of sale</a> · <a href="remboursement.html">Refund policy</a> · <a href="confidentialite.html">Privacy</a></p>
</article>`
      },
      ar: {
        title: "المعلومات القانونية — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>المعلومات القانونية</h1><span class="count-pill">معلومات قانونية</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>آخر تحديث:</strong> ديسمبر 2026</p>
  <h2>1. ناشر الموقع</h2>
  <p><strong>Fiches.ma</strong> (من Ousstadi.com) خدمة عبر الإنترنت صُممت ونُشرت من طرف <strong>مقاول ذاتي</strong> مقيم في <strong>أكادير، المغرب</strong>.</p>
  <ul>
    <li><strong>مسؤول النشر:</strong> مستغل Fiches.ma / Ousstadi.com</li>
    <li><strong>العنوان:</strong> أكادير، المغرب</li>
    <li><strong>الاتصال:</strong> <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a></li>
  </ul>
  <p>ستُضاف معرّفات المقاولة (ICE / السجل التجاري) إلى هذه الصفحة بمجرد الحصول عليها.</p>
  <h2>2. موضوع الموقع</h2>
  <p>Fiches.ma منصة تربوية تساعد الأساتذة في المغرب على إعداد الجذاذات التربوية وحفظها وتنظيمها وطباعتها وتحميلها للابتدائي والإعدادي والثانوي، باستعمال نموذج ذكاء اصطناعي.</p>
  <h2>3. الاستضافة ومقدمو الخدمات التقنية</h2>
  <ul>
    <li><strong>صفحات الموقع:</strong> GitHub Pages (GitHub, Inc.)</li>
    <li><strong>قاعدة البيانات والحسابات ووظائف الخادم:</strong> Supabase (منطقة eu-west-1، إيرلندا)</li>
    <li><strong>إرسال البريد الإلكتروني (إعادة تعيين كلمة المرور، الإشعارات):</strong> Brevo</li>
    <li><strong>الحماية من الروبوتات عند التسجيل:</strong> Cloudflare Turnstile</li>
    <li><strong>توليد محتوى الجذاذات:</strong> DeepSeek</li>
  </ul>
  <h2>4. الملكية الفكرية</h2>
  <p>اسم Fiches.ma والشعار والواجهة والنصوص والعناصر الرسومية للموقع ملك لناشره، ما لم يُذكر خلاف ذلك. الجذاذات المُولّدة من المستخدمين تخصهم؛ ويحتفظ الناشر بحق استعمال الجذاذات المنشورة في المكتبة العامة فقط بموافقة أصحابها عبر ميزة المشاركة.</p>
  <h2>5. المسؤولية</h2>
  <p>تُولّد الجذاذات تلقائيًا بالذكاء الاصطناعي وقد تحتوي على أخطاء أو تقريبات. يبقى الأستاذ مسؤولًا عن مراجعة كل جذاذة والتحقق منها وتكييفها قبل استعمالها في القسم. لا يمكن تحميل الناشر مسؤولية ضرر ناتج عن استعمال محتوى غير مُتحقق منه.</p>
  <h2>6. الروابط الخارجية</h2>
  <p>قد يحتوي الموقع على روابط لخدمات طرف ثالث (مثل أدوات الدفع أو المشاركة). الناشر غير مسؤول عن محتوى أو ممارسات هذه الخدمات.</p>
  <h2>7. القانون المطبق</h2>
  <p>تخضع هذه المعلومات القانونية للقانون المغربي. في حالة نزاع تختص محاكم أكادير المختصة، مع مراعاة حقوق المستهلك.</p>
  <p style="margin-top:20px">راجع أيضًا: <a href="cgu.html">شروط الاستخدام</a> · <a href="cgv.html">شروط البيع</a> · <a href="remboursement.html">سياسة الاسترجاع</a> · <a href="confidentialite.html">الخصوصية</a></p>
</article>`
      }
    },

    "confidentialite.html": {
      en: {
        title: "Privacy policy — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>Privacy policy</h1><span class="count-pill">Personal data</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>Last updated:</strong> December 2026</p>
  <h2>1. Controller</h2>
  <p>Fiches.ma (by Ousstadi.com), a self-employed entrepreneur based in Agadir, Morocco. Contact: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a>.</p>
  <h2>2. Data collected</h2>
  <ul>
    <li><strong>Account:</strong> name, email address, school (optional), password (stored hashed by Supabase Auth, never readable), role and activation/expiry status of access.</li>
    <li><strong>Profile photo:</strong> avatar chosen from the proposed illustrations or uploaded image (cropped and compressed) saved in your profile.</li>
    <li><strong>Sheets:</strong> content of the joudadas you create (title, level, subject, lesson, phases, notes, design/colour).</li>
    <li><strong>Messages and news:</strong> messages exchanged with the administrator, replies, comments and reactions on news posts.</li>
    <li><strong>Usage:</strong> number of generations and tokens consumed (for statistics and cost control), pages visited (internal anonymous statistics).</li>
    <li><strong>Technical:</strong> temporary IP address to limit abuse (generation quotas, sign-ups) and Turnstile anti-bot token.</li>
  </ul>
  <h2>3. Purpose</h2>
  <p>This data is used only to operate the service: login, saving your sheets and profile, AI generation, messaging, usage statistics and security. No data is sold or used for advertising.</p>
  <h2>4. Hosting and processors</h2>
  <ul>
    <li><strong>Supabase</strong> (eu-west-1 region, Ireland): PostgreSQL database, authentication and server functions.</li>
    <li><strong>DeepSeek</strong>: the lesson text (not your account data) is sent to write the sheet.</li>
    <li><strong>GitHub Pages</strong>: hosting of the site pages.</li>
    <li><strong>Brevo</strong>: sending transactional emails (password reset, account-related notifications).</li>
    <li><strong>Cloudflare Turnstile</strong>: anti-bot verification during sign-up.</li>
  </ul>
  <h2>5. Retention</h2>
  <p>Your sheets and account are kept as long as your account exists. You can request deletion of your account or sheets at any time from the administrator. Messages and notifications are kept as long as the account exists or can be deleted by the user (Messages page) and by the administrator.</p>
  <h2>6. Your rights</h2>
  <p>In accordance with Moroccan law No. 09-08 on the protection of individuals with regard to the processing of personal data, you can access your data, correct it (in Profile/Settings) or request its deletion by contacting us.</p>
  <h2>7. Security</h2>
  <p>Passwords are hashed, sessions are signed and protected, and access to each account's data is isolated at database level (Supabase RLS). Passwords must contain at least 6 characters, including a letter, a number and a special character.</p>
  <h2>8. Local storage and cookies</h2>
  <p>The site does not use advertising cookies. It stores certain necessary technical data in your browser: session token, chosen language, display preferences (intro video seen, notifications), favourites and local drafts, as well as locally written reviews. You can clear them at any time from Settings → Clear local data or via your browser settings.</p>
  <h2>9. Contact</h2>
  <p>For any data-related request: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> — see also the <a href="mentions-legales.html">legal notice</a> and the <a href="cgu.html">ToU</a>.</p>
</article>`
      },
      ar: {
        title: "سياسة الخصوصية — Fiches.ma",
        html: `
<div class="doc-title-row"><h1>سياسة الخصوصية</h1><span class="count-pill">البيانات الشخصية</span></div>
<hr class="doc-rule">
<article class="card" style="padding:26px;max-width:860px;line-height:1.75">
  <p><strong>آخر تحديث:</strong> ديسمبر 2026</p>
  <h2>1. المسؤول</h2>
  <p>Fiches.ma (من Ousstadi.com)، مقاول ذاتي مقيم في أكادير، المغرب. الاتصال: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a>.</p>
  <h2>2. البيانات المجمعة</h2>
  <ul>
    <li><strong>الحساب:</strong> الاسم، البريد الإلكتروني، المؤسسة (اختياري)، كلمة المرور (مخزنة مشفّرة عبر Supabase Auth ولا يمكن قراءتها)، الدور وحالة تفعيل/انتهاء الوصول.</li>
    <li><strong>صورة الملف الشخصي:</strong> صورة رمزية مختارة من الصور المقترحة أو صورة مرفوعة (تُقص وتُضغط) تُحفظ في ملفك الشخصي.</li>
    <li><strong>الجذاذات:</strong> محتوى الجذاذات التي تنشئها (العنوان، المستوى، المادة، الدرس، المراحل، الملاحظات، التصميم/اللون).</li>
    <li><strong>الرسائل والأخبار:</strong> الرسائل المتبادلة مع المسؤول، الردود، التعليقات والتفاعلات على الأخبار.</li>
    <li><strong>الاستعمال:</strong> عدد عمليات التوليد والرموز المستهلكة (للإحصائيات وضبط التكاليف)، الصفحات التي تمت زيارتها (إحصائيات داخلية مجهولة).</li>
    <li><strong>تقني:</strong> عنوان IP مؤقت للحد من الاستعمال المسيء (حصص التوليد، التسجيل) ورمز Turnstile لمكافحة الروبوتات.</li>
  </ul>
  <h2>3. الغاية</h2>
  <p>تُستعمل هذه البيانات فقط لتشغيل الخدمة: تسجيل الدخول، حفظ جذاذاتك وملفك الشخصي، التوليد بالذكاء الاصطناعي، المراسلة، إحصائيات الاستعمال والأمن. لا تُباع أي بيانات ولا تُستعمل للإعلانات.</p>
  <h2>4. الاستضافة والمعالجون</h2>
  <ul>
    <li><strong>Supabase</strong> (منطقة eu-west-1، إيرلندا): قاعدة بيانات PostgreSQL، المصادقة ووظائف الخادم.</li>
    <li><strong>DeepSeek</strong>: يُرسل نص الدرس (وليس بيانات حسابك) لكتابة الجذاذة.</li>
    <li><strong>GitHub Pages</strong>: استضافة صفحات الموقع.</li>
    <li><strong>Brevo</strong>: إرسال رسائل البريد الإلكتروني (إعادة تعيين كلمة المرور، إشعارات الحساب).</li>
    <li><strong>Cloudflare Turnstile</strong>: التحقق من عدم وجود روبوت عند التسجيل.</li>
  </ul>
  <h2>5. الاحتفاظ بالبيانات</h2>
  <p>تُحفظ جذاذاتك وحسابك ما دام حسابك موجودًا. يمكنك طلب حذف حسابك أو جذاذاتك في أي وقت من المسؤول. تُحفظ الرسائل والإشعارات ما دام الحساب موجودًا أو يمكن للمستخدم حذفها (صفحة الرسائل) وللمسؤول كذلك.</p>
  <h2>6. حقوقك</h2>
  <p>وفقًا للقانون المغربي رقم 09-08 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي، يمكنك الولوج إلى بياناتك وتصحيحها (في الملف الشخصي/الإعدادات) أو طلب حذفها بالاتصال بنا.</p>
  <h2>7. الأمن</h2>
  <p>كلمات المرور مشفّرة، والجلسات موقّعة ومحمية، والولوج إلى بيانات كل حساب معزول على مستوى قاعدة البيانات (RLS Supabase). يجب أن تتكون كلمة المرور من 6 أحرف على الأقل، بما فيها حرف ورقم ورمز خاص.</p>
  <h2>8. التخزين المحلي وملفات تعريف الارتباط</h2>
  <p>لا يستعمل الموقع ملفات تعريف ارتباط إعلانية. يخزّن في متصفحك بعض البيانات التقنية الضرورية: رمز الجلسة، اللغة المختارة، تفضيلات العرض (مشاهدة الفيديو التعريفي، الإشعارات)، المفضلة والمسودات المحلية، وكذلك الآراء المكتوبة محليًا. يمكنك حذفها في أي وقت من الإعدادات ← حذف البيانات المحلية أو من إعدادات المتصفح.</p>
  <h2>9. الاتصال</h2>
  <p>لأي طلب متعلق بالبيانات: <a href="mailto:youssefcontact13@gmail.com">youssefcontact13@gmail.com</a> — راجع أيضًا <a href="mentions-legales.html">المعلومات القانونية</a> و<a href="cgu.html">شروط الاستخدام</a>.</p>
</article>`
      }
    }
  };

  function pageKey() {
    const path = String(window.location.pathname || "").split("/").pop() || "";
    return path.toLowerCase();
  }

  const key = pageKey();
  const data = PAGES[key];
  if (!data) return;

  let originalHtml = null;
  let originalTitle = null;

  function apply(locale) {
    const main = document.getElementById("main");
    if (!main) return;
    if (originalHtml === null) {
      originalHtml = main.innerHTML;
      originalTitle = document.title;
    }
    const translated = locale === "fr" ? null : data[locale];
    if (!translated) {
      main.innerHTML = originalHtml;
      document.title = originalTitle;
      return;
    }
    main.innerHTML = translated.html;
    document.title = translated.title;
  }

  NS.ready(function () {
    apply(NS.i18n.locale());
    document.addEventListener("joudada:locale", function (event) {
      apply((event && event.detail && event.detail.locale) || NS.i18n.locale());
    });
  });
})();
