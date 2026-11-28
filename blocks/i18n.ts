// blocks/i18n.ts — langue d'une page et textes fixes vus par l'acheteur.
//
// La langue est un réglage de la page (racine Puck). L'espace vendeur reste en
// français. Les traductions arabes sont à relire par Salah.

export const PAGE_LANGS = ["fr", "ar"] as const;
export type PageLang = (typeof PAGE_LANGS)[number];

export function isPageLang(value: unknown): value is PageLang {
  return typeof value === "string" && (PAGE_LANGS as readonly string[]).includes(value);
}

export type BuyerText = {
  quantity: string;
  decrease: string;
  increase: string;
  fullName: string;
  phone: string;
  /** Libellé caché de l'email du pied de page. */
  email: string;
  phonePlaceholder: string;
  wilaya: string;
  chooseWilaya: string;
  commune: string;
  chooseWilayaFirst: string;
  chooseCommune: string;
  loadingCommunes: string;
  communesError: string;
  address: string;
  deliveryType: string;
  home: string;
  office: string;
  shipping: string;
  total: string;
  cod: string;
  sending: string;
  soldOutForm: string;
  /** « {amount} » : montant économisé. */
  save: string;
  soldOut: string;
  unavailable: string;
  photos: string;
  /** « {name} », « {n} » : nom du produit, numéro de la photo. */
  photoAlt: string;
  returnPolicy: string;
  thanksTitle: string;
  /** « {shop} » : nom de la boutique. */
  thanksCall: string;
  thanksCod: string;
  reference: string;
  backToShop: string;
  /** « {n} » : nombre d'avis. */
  reviewsCount: string;
  /** « {n} » : note sur 5. */
  ratingOutOf: string;
  offerEndsIn: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  /** Bouton collant du téléphone, quand le vendeur n'a pas écrit le sien. */
  orderNow: string;
  menu: string;
  homePage: string;
  cart: string;
  addToCart: string;
  addedToCart: string;
  viewCart: string;
  cartTitle: string;
  cartEmpty: string;
  continueShopping: string;
  remove: string;
  checkoutTitle: string;
  catalogueTitle: string;
  search: string;
  searchPlaceholder: string;
  allProducts: string;
  sortLabel: string;
  sortRecent: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  sortName: string;
  noResults: string;
  previous: string;
  next: string;
  pageOf: string;
  resultsCount: string;
  related: string;
  priceChanged: string;
  noLongerAvailable: string;
  errors: {
    generic: string;
    network: string;
    variantId: string;
    quantity: string;
    customerName: string;
    phone: string;
    wilayaCode: string;
    commune: string;
    address: string;
    deliveryType: string;
    items: string;
  };
};

export const BUYER_TEXT: Record<PageLang, BuyerText> = {
  fr: {
    quantity: "Quantité",
    decrease: "Diminuer la quantité",
    increase: "Augmenter la quantité",
    fullName: "Nom complet",
    phone: "Téléphone",
    email: "Email",
    phonePlaceholder: "05 55 12 34 56",
    wilaya: "Wilaya",
    chooseWilaya: "Choisissez votre wilaya",
    commune: "Commune",
    chooseWilayaFirst: "Choisissez d'abord la wilaya",
    chooseCommune: "Choisissez votre commune",
    loadingCommunes: "Chargement…",
    communesError: "Impossible de charger les communes. Réessayez.",
    address: "Adresse",
    deliveryType: "Livraison",
    home: "À domicile",
    office: "Au bureau de livraison",
    shipping: "Livraison",
    total: "Total",
    cod: "Paiement à la livraison.",
    sending: "Envoi en cours…",
    soldOutForm: "Rupture de stock : ce produit n'est plus disponible pour le moment.",
    save: "Économisez {amount}",
    soldOut: "Rupture de stock",
    unavailable: "épuisé",
    photos: "Photos du produit",
    photoAlt: "{name} — photo {n}",
    returnPolicy: "Politique de retour",
    thanksTitle: "Merci ! Votre commande est enregistrée.",
    thanksCall: "{shop} va vous appeler pour confirmer votre commande. Gardez votre téléphone à portée de main.",
    thanksCod: "Vous paierez à la livraison.",
    reference: "Référence de votre commande :",
    backToShop: "Retour à la boutique",
    reviewsCount: "{n} avis",
    ratingOutOf: "{n} sur 5",
    offerEndsIn: "L'offre se termine dans",
    days: "jours",
    hours: "heures",
    minutes: "min",
    seconds: "s",
    orderNow: "Commander",
    menu: "Menu",
    homePage: "Accueil",
    cart: "Panier",
    addToCart: "Ajouter au panier",
    addedToCart: "Ajouté au panier.",
    viewCart: "Voir le panier",
    cartTitle: "Votre panier",
    cartEmpty: "Votre panier est vide.",
    continueShopping: "Continuer mes achats",
    remove: "Retirer",
    checkoutTitle: "Vos coordonnées pour la livraison",
    catalogueTitle: "Catalogue",
    search: "Rechercher",
    searchPlaceholder: "Rechercher un produit",
    allProducts: "Tous les produits",
    sortLabel: "Trier :",
    sortRecent: "Nouveautés",
    sortPriceAsc: "Prix croissant",
    sortPriceDesc: "Prix décroissant",
    sortName: "Nom",
    noResults: "Aucun produit ne correspond à votre recherche.",
    previous: "Précédent",
    next: "Suivant",
    pageOf: "Page {n} sur {total}",
    resultsCount: "{n} produit(s)",
    related: "Vous aimerez aussi",
    priceChanged: "Le prix de cet article a changé.",
    noLongerAvailable: "Cet article n'est plus disponible : retirez-le pour commander.",
    errors: {
      generic: "La commande n'a pas pu être envoyée. Réessayez.",
      network: "Connexion impossible. Vérifiez votre réseau et réessayez : votre commande ne sera pas envoyée deux fois.",
      variantId: "Ce choix est épuisé. Choisissez une autre option.",
      quantity: "Quantité invalide.",
      customerName: "Indiquez votre nom complet.",
      phone: "Numéro de téléphone invalide.",
      wilayaCode: "Choisissez votre wilaya.",
      commune: "Choisissez votre commune.",
      address: "Indiquez votre adresse.",
      deliveryType: "Choisissez un mode de livraison.",
      items: "Un article du panier n'est plus disponible dans la quantité choisie. Modifiez le panier et réessayez.",
    },
  },
  ar: {
    quantity: "الكمية",
    decrease: "إنقاص الكمية",
    increase: "زيادة الكمية",
    fullName: "الاسم الكامل",
    phone: "رقم الهاتف",
    email: "البريد الإلكتروني",
    phonePlaceholder: "05 55 12 34 56",
    wilaya: "الولاية",
    chooseWilaya: "اختر ولايتك",
    commune: "البلدية",
    chooseWilayaFirst: "اختر الولاية أولاً",
    chooseCommune: "اختر بلديتك",
    loadingCommunes: "جارٍ التحميل…",
    communesError: "تعذّر تحميل البلديات. حاول مرة أخرى.",
    address: "العنوان",
    deliveryType: "التوصيل",
    home: "إلى المنزل",
    office: "إلى مكتب التوصيل",
    shipping: "التوصيل",
    total: "المجموع",
    cod: "الدفع عند الاستلام.",
    sending: "جارٍ الإرسال…",
    soldOutForm: "نفد المخزون: هذا المنتج غير متوفر حالياً.",
    save: "وفّر {amount}",
    soldOut: "نفد المخزون",
    unavailable: "نفد",
    photos: "صور المنتج",
    photoAlt: "{name} — الصورة {n}",
    returnPolicy: "سياسة الإرجاع",
    thanksTitle: "شكراً! تم تسجيل طلبك.",
    thanksCall: "سيتصل بك {shop} لتأكيد طلبك. أبقِ هاتفك قريباً منك.",
    thanksCod: "ستدفع عند الاستلام.",
    reference: "رقم طلبك:",
    backToShop: "العودة إلى المتجر",
    reviewsCount: "{n} تقييم",
    ratingOutOf: "{n} من 5",
    offerEndsIn: "ينتهي العرض خلال",
    days: "يوم",
    hours: "ساعة",
    minutes: "دقيقة",
    seconds: "ثانية",
    orderNow: "اطلب الآن",
    menu: "القائمة",
    homePage: "الرئيسية",
    cart: "السلة",
    addToCart: "أضف إلى السلة",
    addedToCart: "أُضيف إلى السلة.",
    viewCart: "عرض السلة",
    cartTitle: "سلتك",
    cartEmpty: "سلتك فارغة.",
    continueShopping: "مواصلة التسوق",
    remove: "حذف",
    checkoutTitle: "معلوماتك للتوصيل",
    catalogueTitle: "الكتالوج",
    search: "بحث",
    searchPlaceholder: "ابحث عن منتج",
    allProducts: "كل المنتجات",
    sortLabel: "ترتيب:",
    sortRecent: "الأحدث",
    sortPriceAsc: "السعر من الأقل",
    sortPriceDesc: "السعر من الأعلى",
    sortName: "الاسم",
    noResults: "لا يوجد منتج يطابق بحثك.",
    previous: "السابق",
    next: "التالي",
    pageOf: "الصفحة {n} من {total}",
    resultsCount: "{n} منتج",
    related: "قد يعجبك أيضاً",
    priceChanged: "تغيّر سعر هذا المنتج.",
    noLongerAvailable: "هذا المنتج لم يعد متوفراً: احذفه لإتمام الطلب.",
    errors: {
      generic: "تعذّر إرسال الطلب. حاول مرة أخرى.",
      network: "تعذّر الاتصال. تحقّق من الشبكة وحاول مرة أخرى: لن يُرسَل طلبك مرتين.",
      variantId: "هذا الاختيار نفد. اختر خياراً آخر.",
      quantity: "الكمية غير صحيحة.",
      customerName: "أدخل اسمك الكامل.",
      phone: "رقم الهاتف غير صحيح.",
      wilayaCode: "اختر ولايتك.",
      commune: "اختر بلديتك.",
      address: "أدخل عنوانك.",
      deliveryType: "اختر طريقة التوصيل.",
      items: "أحد منتجات السلة لم يعد متوفراً بالكمية المختارة. عدّل السلة وحاول مرة أخرى.",
    },
  },
};

/** Remplace « {clé} » dans un texte traduit. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}
