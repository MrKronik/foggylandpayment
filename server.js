const express = require('express');
const cors = require('cors');
const YooKassa = require('yookassa');

const app = express();
app.use(cors());
app.use(express.json());

// Берём ключи из переменных окружения Render (безопасно)
const shopId = process.env.SHOP_ID;
const secretKey = process.env.SECRET_KEY;
const yooKassa = new YooKassa({ shopId, secretKey });

// Создание платежа
app.post('/create-payment', async (req, res) => {
  try {
    const { nickname, productName, amount } = req.body;

    const payment = await yooKassa.createPayment({
      amount: {
        value: amount.toFixed(2),
        currency: 'RUB'
      },
      capture: true,
      confirmation: {
        type: 'redirect',
        return_url: 'https://site.foggyland.ru'  // куда вернётся пользователь после оплаты
      },
      description: `${productName} для ${nickname}`,
      metadata: { nickname, productName }
    });

    res.json({ success: true, paymentUrl: payment.confirmation.confirmation_url });
  } catch (err) {
    console.error('Ошибка создания платежа:', err);
    res.status(500).json({ success: false, error: 'Не удалось создать платёж' });
  }
});

// Webhook для уведомлений от ЮKassa (опционально)
app.post('/webhook', (req, res) => {
  const event = req.body;
  if (event.event === 'payment.succeeded') {
    const { nickname, productName } = event.object.metadata;
    console.log(`✅ Оплата прошла: ${nickname} купил ${productName}`);
    // Здесь можно добавить выдачу через RCON или запись в БД
  }
  res.status(200).send('OK');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Сервер запущен на порту ${PORT}`));
