// templates/arabic.ts — version arabe des modèles.
//
// Chaque modèle garde sa mise en page et ses photos ; seuls les textes, la langue et
// les polices changent. Les textes arabes sont rangés par identifiant de section et
// appliqués au modèle français (arabicVersion). Un test vérifie qu'aucun texte
// français ne reste (templates/arabic.test.ts). Textes à relire par Salah.

type Overrides = { root: Record<string, unknown>; blocks: Record<string, Record<string, unknown>> };

const GUARANTEES = {
  title: "اطلب وأنت مطمئن",
  items: [
    { title: "التوصيل إلى 69 ولاية", text: "إلى المنزل أو إلى أقرب مكتب توصيل." },
    { title: "الدفع عند الاستلام", text: "تدفع نقداً عندما يصبح الطرد بين يديك." },
    { title: "تأكيد عبر الهاتف", text: "نتصل بك قبل الإرسال للتحقق من طلبك." },
  ],
};

const FAQ_COMMON = [
  { question: "متى يصلني طلبي؟", answer: "خلال 2 إلى 5 أيام عمل حسب ولايتك. نتصل بك قبل الإرسال لتأكيد العنوان." },
  { question: "كيف يتم الدفع؟", answer: "نقداً عند الاستلام. لا تدفع أي شيء عبر الإنترنت." },
];

const faq = (...extra: { question: string; answer: string }[]) => ({ title: "الأسئلة الشائعة", items: [...FAQ_COMMON, ...extra] });

const reviews = (...items: [string, string, string][]) => ({
  title: "زبائن وثقوا بنا",
  items: items.map(([name, city, text]) => ({ name, city, text })),
});

const ORDER = { buttonLabel: "اطلب الآن" };
const order = (title: string) => ({ title, submitLabel: "تأكيد الطلب" });

const ROOT_ELEGANT = { lang: "ar", headingFont: "amiri", bodyFont: "tajawal", stickyLabel: "" };
const ROOT_MODERN = { lang: "ar", headingFont: "cairo", bodyFont: "tajawal", stickyLabel: "" };

export const ARABIC: Record<string, Overrides> = {
  "landing-fr": {
    root: { lang: "ar", headingFont: "cairo", bodyFont: "tajawal", stickyLabel: "" },
    blocks: {
      "hero-1": { title: "اسم منتجك", subtitle: "<p>جملة تقول لماذا سيحب زبائنك هذا المنتج.</p>", buttonLabel: "اطلب الآن" },
      "product-1": ORDER,
      "avantages-1": { ...GUARANTEES, title: "لماذا تطلب منا" },
      "avis-1": reviews(["اسم الزبون", "الولاية", "ضع هنا رأي زبون حقيقي: ما أعجبه، التوصيل، الجودة."]),
      "order-form-1": order("اطلب الآن وادفع عند الاستلام"),
      "faq-1": faq({ question: "وإذا لم يناسبني المنتج؟", answer: "اتصل بنا خلال 7 أيام من الاستلام: سنجد لك حلاً." }),
      "footer-1": { shopName: "متجري", returnPolicy: "<p>استبدال أو استرجاع خلال 7 أيام من التوصيل، بشرط عدم استعمال المنتج.</p>" },
    },
  },
  mode: {
    root: ROOT_ELEGANT,
    blocks: {
      "hero-mode": {
        title: "الأناقة في كل يوم",
        subtitle: "<p>قطع خالدة مفصّلة من خامات راقية، تصلك إلى باب بيتك في كل الجزائر.</p>",
        buttonLabel: "اكتشفي القطعة",
      },
      "product-mode": ORDER,
      "avantages-mode": {
        title: "لماذا تختارينا",
        body: "<p><strong>خامات مختارة.</strong> قطن ممشّط وكتان وصوف ناعم، اخترناها لمتانتها ونعومة ملمسها.</p><p><strong>تفصيل متقن.</strong> مقاسات مضبوطة، ودليل يساعدك على اختيار مقاسك من أول مرة.</p><p><strong>تشاهدين قبل أن تدفعي.</strong> الدفع عند الاستلام، عندما تصبح القطعة بين يديك.</p>",
      },
      "tailles-mode": {
        title: "دليل المقاسات",
        headers: { c1: "المقاس", c2: "الصدر (سم)", c3: "الخصر (سم)", c4: "الورك (سم)" },
        note: "خذي قياساتك دون شدّ الشريط. إذا كنت بين مقاسين، اختاري المقاس الأكبر.",
      },
      "ambiance-mode": { alt: "علّاقة ملابس بألوان هادئة في شقة مضيئة", caption: "تشكيلة صُمّمت لتُلبس كل يوم." },
      "garanties-mode": GUARANTEES,
      "avis-mode": reviews(
        ["أمينة", "وهران", "الخامة أجمل في الواقع، والمقاس مطابق للدليل."],
        ["ياسمين", "الجزائر", "وصلت في ثلاثة أيام ومغلّفة جيداً. دفعت عند الاستلام."],
        ["نادية", "سطيف", "قصّة أنيقة، أنصح بها. اتصل الموزّع قبل أن يأتي."],
      ),
      "commande-mode": order("اطلبي قطعتك"),
      "faq-mode": faq(
        { question: "كيف أختار مقاسي؟", answer: "قارني قياساتك بدليل المقاسات. إذا كنت بين مقاسين، اختاري الأكبر." },
        { question: "وإذا لم يناسبني المقاس؟", answer: "اتصلي بنا خلال 7 أيام من الاستلام: نتكفّل بالاستبدال." },
      ),
      "pied-mode": { shopName: "دار لينا", returnPolicy: "<p>استبدال مجاني خلال 7 أيام إذا لم يناسبك المقاس، بشرط ألا تُلبس القطعة وأن تكون في تغليفها الأصلي.</p>" },
    },
  },
  chaussures: {
    root: ROOT_MODERN,
    blocks: {
      "hero-chaussures": {
        title: "جلد مصنوع بإتقان",
        subtitle: "<p>أحذية من الجلد الطبيعي، مريحة من أول خطوة. الدفع عند الاستلام.</p>",
        buttonLabel: "اختر مقاسك",
      },
      "product-chaussures": ORDER,
      "avantages-chaussures": {
        title: "ما يصنع الفرق",
        body: "<p><strong>جلد طبيعي فاخر.</strong> خامة تتنفّس، تزداد جمالاً مع الوقت وتحافظ على شكلها.</p><p><strong>راحة من اليوم الأول.</strong> نعل مرن وبطانة داخلية: لا حاجة لفترة تعوّد.</p><p><strong>المقاس المناسب.</strong> من 39 إلى 45، مع الاستبدال إذا لم يناسبك.</p>",
      },
      "tailles-chaussures": {
        title: "دليل المقاسات",
        headers: { c1: "المقاس", c2: "طول القدم (سم)" },
        rows: [{ c2: "25" }, { c2: "25.7" }, { c2: "26.3" }, { c2: "27" }, { c2: "27.7" }, { c2: "28.3" }, { c2: "29" }],
        note: "قِس قدمك في المساء والكعب ملتصق بالحائط. إذا كنت بين مقاسين، اختر الأكبر.",
      },
      "ambiance-chaussures": { alt: "حذاء جلدي أسود برباط موضوع على أرضية خشبية", caption: "خياطة متقنة وتلميع يدوي." },
      "garanties-chaussures": GUARANTEES,
      "avis-chaussures": reviews(
        ["كريم", "الجزائر", "جلد ذو جودة وتشطيب نظيف. المقاس مضبوط."],
        ["ياسين", "البليدة", "مريح من أول يوم. توصيل سريع."],
        ["مهدي", "عنابة", "زوج جميل جداً. استبدلته بمقاس أكبر دون أي مشكلة."],
      ),
      "commande-chaussures": order("اطلب زوجك"),
      "faq-chaussures": faq(
        { question: "كيف أختار مقاسي؟", answer: "قِس قدمك وقارنها بدليل المقاسات. إذا كنت بين مقاسين، اختر الأكبر." },
        { question: "وإذا لم يناسبني المقاس؟", answer: "اتصل بنا خلال 7 أيام من الاستلام: نستبدل لك الزوج." },
      ),
      "pied-chaussures": { shopName: "ورشة الجلد", returnPolicy: "<p>استبدال المقاس مجاناً خلال 7 أيام، بشرط ألا يُلبس الحذاء وأن يكون في علبته.</p>" },
    },
  },
  beaute: {
    root: ROOT_ELEGANT,
    blocks: {
      "hero-beaute": { title: "بشرة مشرقة بشكل طبيعي", subtitle: "<p>عناية لطيفة بقوام خفيف، لروتين بسيط وفعّال.</p>", buttonLabel: "اكتشفي المنتج" },
      "product-beaute": ORDER,
      "avantages-beaute": {
        title: "روتينك في ثلاث خطوات",
        body: "<p><strong>التنظيف.</strong> بشرة نظيفة وناعمة دون شدّ.</p><p><strong>الترطيب.</strong> قوام يتغلغل بسرعة ولا يترك أثراً لزجاً.</p><p><strong>الإشراق.</strong> بشرة مضيئة يوماً بعد يوم.</p>",
      },
      "ambiance-beaute": { alt: "قوارير بقطّارة وعلبة كريم على قماش فاتح", caption: "تركيبات تناسب كل أنواع البشرة." },
      "garanties-beaute": GUARANTEES,
      "avis-beaute": reviews(
        ["سارة", "قسنطينة", "بشرتي أنعم بعد أسبوعين، والرائحة جميلة جداً."],
        ["لينة", "تلمسان", "المنتج مطابق ومغلّف جيداً، ودفعت عند الاستلام."],
        ["إيمان", "بجاية", "قوام خفيف ويناسب بشرتي الحساسة."],
      ),
      "commande-beaute": order("اطلبي منتجك"),
      "faq-beaute": faq(
        { question: "هل يناسب البشرة الحساسة؟", answer: "نعم، التركيبة لطيفة. جرّبيه على منطقة صغيرة قبل أول استعمال." },
        { question: "كم تدوم القارورة؟", answer: "حوالي شهر مع الاستعمال اليومي." },
      ),
      "pied-beaute": { shopName: "إشراقة طبيعية", returnPolicy: "<p>منتج غير مفتوح: يُسترجع أو يُستبدل خلال 7 أيام من التوصيل.</p>" },
    },
  },
  montres: {
    root: ROOT_ELEGANT,
    blocks: {
      "hero-montres": {
        title: "الوقت بكل أناقة",
        subtitle: "<p>ساعات بتصميم راقٍ، بسوار جلدي أو فولاذي، تصلك في علبتها.</p>",
        buttonLabel: "شاهد الساعة",
      },
      "product-montres": ORDER,
      "avantages-montres": {
        title: "صُنعت لتدوم",
        body: "<p><strong>حركة دقيقة.</strong> آلية كوارتز موثوقة، تضبط الوقت يوماً بعد يوم.</p><p><strong>تشطيب متقن.</strong> هيكل مصقول وزجاج مقاوم للخدوش وسوار مريح.</p><p><strong>جاهزة للإهداء.</strong> تصلك في علبتها، مع بطاقة إن أردت.</p>",
      },
      "ambiance-montres": { alt: "ساعة بمينا أسود مزيّن بالكواكب على المعصم", caption: "تفصيل يلفت الأنظار." },
      "garanties-montres": GUARANTEES,
      "avis-montres": reviews(
        ["سفيان", "وهران", "أهديتها لأبي ولم يعد يفارقها. العلبة رائعة."],
        ["رانيا", "الجزائر", "أجمل من الصور. وصلت في 48 ساعة."],
        ["وليد", "باتنة", "تشطيب جيد وسوار مريح. أنصح بها."],
      ),
      "commande-montres": order("اطلب ساعتك"),
      "faq-montres": faq(
        { question: "هل الساعة مضمونة؟", answer: "نعم، مضمونة لمدة سنة ضد أي عيب في الصنع." },
        { question: "هل يمكنني إهداؤها؟", answer: "بالتأكيد: تصلك في علبتها جاهزة للإهداء." },
      ),
      "pied-montres": { shopName: "ساعة الذهب", returnPolicy: "<p>استبدال أو استرجاع خلال 7 أيام، بشرط ألا تُلبس الساعة وأن تكون في علبتها الأصلية.</p>" },
    },
  },
  maison: {
    root: ROOT_MODERN,
    blocks: {
      "hero-maison": {
        title: "أغراض بطابع مميّز",
        subtitle: "<p>أوانٍ خزفية وأدوات مختارة لتدوم، من الاستعمال اليومي إلى الموائد الكبيرة.</p>",
        buttonLabel: "اكتشف المنتج",
      },
      "product-maison": ORDER,
      "avantages-maison": {
        title: "لماذا تختاره",
        body: "<p><strong>خزف مزجّج.</strong> جميل ومتين وسهل التنظيف.</p><p><strong>مصمّم للاستعمال.</strong> يُغسل في غسالة الأواني ويدخل الميكروويف.</p><p><strong>يصلك سليماً.</strong> تغليف مقوّى نتحقّق منه قبل كل إرسال.</p>",
      },
      "ambiance-maison": { alt: "أوعية خزفية بيضاء وأدوات خشبية على سطح مطبخ مضيء", caption: "متعة الأشياء الجميلة في كل يوم." },
      "garanties-maison": GUARANTEES,
      "avis-maison": reviews(
        ["فاطمة", "تيزي وزو", "أوانٍ رائعة، ولم ينكسر شيء عند التوصيل."],
        ["سامية", "الجزائر", "تماماً كما في الصور. استقبال ممتاز عبر الهاتف."],
        ["هدى", "مستغانم", "جودة جميلة، وتغيّر شكل مائدتي."],
      ),
      "commande-maison": order("اطلب منتجك"),
      "faq-maison": faq(
        { question: "هل المنتجات محميّة جيداً؟", answer: "كل قطعة مغلّفة على حدة. وأي منتج يصل متضرراً نستبدله." },
        { question: "هل تُغسل في غسالة الأواني؟", answer: "نعم، على 50 درجة كحدّ أقصى. والغسل باليد يحافظ على لمعانها أطول." },
      ),
      "pied-maison": { shopName: "فن المائدة", returnPolicy: "<p>منتج وصل متضرراً: يُستبدل دون مصاريف. استبدال خلال 7 أيام لمنتج غير مستعمل.</p>" },
    },
  },
};

ARABIC.boutique = {
  root: { lang: "ar", headingFont: "cairo", bodyFont: "tajawal", stickyLabel: "" },
  blocks: {
    "entete-boutique": {
      shopName: "متجري",
      links: [{ label: "الرئيسية" }, { label: "منتجاتنا" }, { label: "من نحن" }, { label: "اتصل بنا" }],
    },
    "hero-boutique": { title: "تشكيلة جديدة", subtitle: "<p>قطع مختارة بعناية، تصلك إلى كل الجزائر. تدفع عند الاستلام.</p>", buttonLabel: "شاهد المنتجات" },
    catalogue: { title: "منتجاتنا" },
    "garanties-boutique": {
      ...GUARANTEES,
      items: [GUARANTEES.items[0], GUARANTEES.items[1], { title: "استبدال خلال 7 أيام", text: "تريد تغيير المقاس أو اللون؟ نتكفّل بالاستبدال." }],
    },
    "avis-boutique": reviews(["اسم الزبون", "الولاية", "ضع هنا رأي زبون حقيقي: ما أعجبه، التوصيل، الجودة."]),
    "faq-boutique": faq({ question: "هل يمكنني طلب عدة منتجات؟", answer: "نعم: أضفها إلى السلة ثم أرسل طلباً واحداً. تُحتسب مصاريف التوصيل مرة واحدة." }),
    "pied-boutique": {
      links: [{ label: "شروط البيع" }, { label: "الخصوصية" }, { label: "الإرجاع والاسترداد" }, { label: "الأسئلة الشائعة" }],
      shopName: "متجري", returnPolicy: "<p>استبدال أو استرجاع خلال 7 أيام من التوصيل، لمنتج غير مستعمل وفي تغليفه الأصلي.</p>" },
  },
};

function merge(base: unknown, patch: unknown): unknown {
  if (Array.isArray(base) && Array.isArray(patch)) {
    return patch.length >= base.length
      ? patch.map((item, index) => merge(base[index], item))
      : base.map((item, index) => (index < patch.length ? merge(item, patch[index]) : item));
  }
  if (base && patch && typeof base === "object" && typeof patch === "object" && !Array.isArray(base)) {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [key, value] of Object.entries(patch as Record<string, unknown>)) out[key] = merge(out[key], value);
    return out;
  }
  return patch === undefined ? base : patch;
}

/** Le modèle en arabe : mêmes sections et photos, textes, langue et polices arabes. */
export function arabicVersion(data: unknown, overrides: Overrides): unknown {
  const page = structuredClone(data) as { root: { props: Record<string, unknown> }; content: { props: Record<string, unknown> & { id: string } }[] };
  page.root.props = merge(page.root.props, overrides.root) as Record<string, unknown>;
  page.content = page.content.map((block) => {
    const patch = overrides.blocks[block.props.id];
    return patch ? { ...block, props: merge(block.props, patch) as typeof block.props } : block;
  });
  return page;
}
