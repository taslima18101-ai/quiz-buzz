কুইজি বাংলা — Android APK প্রজেক্ট

গুরুত্বপূর্ণ: এই প্যাকেজে Android Studio source project আছে; APK ফাইল কম্পাইল করা হয়নি, কারণ তৈরির পরিবেশে Android SDK/Gradle নেই।

APK তৈরির ধাপ:
১) Node.js 22+ দিয়ে মূল ফোল্ডারে npm install চালান, .env.example কপি করে .env বানিয়ে প্রয়োজনীয় AI API key দিন, তারপর npm start চালিয়ে ওয়েব অ্যাপটি হোস্ট করুন।
২) android-app/app/src/main/res/values/strings.xml ফাইলে YOUR-HOSTED-QUIZZY-DOMAIN-এর জায়গায় আপনার HTTPS ওয়েবসাইটের ঠিকানা বসান।
৩) Android Studio-তে android-app ফোল্ডারটি Open করুন। Gradle sync শেষ হলে Build > Build Bundle(s) / APK(s) > Build APK(s) নির্বাচন করুন।
৪) APK পাবেন app/build/outputs/apk/debug/app-debug.apk ফাইলে।

API key কখনো Android অ্যাপ বা ওয়েবের public ফাইলে রাখবেন না। API key শুধু Node.js সার্ভারের .env ফাইলে রাখুন।
