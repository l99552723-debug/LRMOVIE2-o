# कार्य सूची

## LR Movie Mine वेबसाइट को आयात करके Preview और आगे के बदलाव के लिए तैयार करना

- [x] दिए गए मौजूदा LR Movie Mine प्रोजेक्ट सोर्स को उसकी वर्तमान फ़ाइल संरचना और तकनीकी स्टैक सहित आयात करना।
- [x] वेबसाइट को आवश्यक डिपेंडेंसी और रन कॉन्फ़िगरेशन के साथ सफलतापूर्वक चलाना।
- [x] आयातित वेबसाइट का इंटरैक्टिव लाइव प्रीव्यू दिखाना।
- [x] वेबसाइट की मौजूदा सामग्री, लेआउट और कोड में आगे बदलाव करने की सुविधा देना।
- [x] तैयार वेबसाइट को इसी वर्कस्पेस से प्रकाशित करने योग्य बनाना।

## होमपेज कोड रीडायरेक्ट

- [x] होमपेज पर code input और Search बटन देना।
- [x] इनपुट को trim करके lowercase में बदलना; `abc1` पर `https://play4u.org/` पर जाना।
- [x] अन्य किसी code पर `Invalid Code!` alert दिखाना।

## Ramayana Watch code gate

- [x] Ramayana के Watch बटन से YouTube की जगह पहले `abc1` code माँगना।
- [x] सही code पर `https://play4u.org/watch/tt27988879` नई टैब में खोलना; गलत code पर `Invalid Code!` दिखाना।

## मोबाइल PWA install

- [x] Embedded Preview में native install prompt न होने पर Install app बटन वेबसाइट को अलग browser tab में खोले ताकि mobile browser menu से install किया जा सके।
- [x] Manifest में standalone app metadata, छोटा launcher label, और Android icons रखें; iPhone Safari के लिए Apple web-app metadata तथा touch icon जोड़ें।
- [x] Service-worker cache version बदलें ताकि PWA assets का नया set install पर activate हो।

साइट अभी public पर नए बदलावों के साथ publish नहीं हुई है।