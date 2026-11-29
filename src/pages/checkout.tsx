import React, { useEffect, useRef, useState } from 'react';
import type { NextPageWithLayout } from '@/types';
import { useRouter } from 'next/router';
import routes from '@/config/routes';
import GeneralLayout from '@/layouts/_general-layout';
import CartItemList from '@/components/cart/cart-item-list';
import CartEmpty from '@/components/cart/cart-empty';
import Button from '@/components/ui/button';
import PhoneInput from '@/components/ui/forms/phone-input';
import CInput from '@/components/ui/forms/input';
import CTextArea from '@/components/ui/forms/textarea';
import { useCart } from '@/components/cart/lib/cart.context';
import usePrice from '@/lib/hooks/use-price';
import Seo from '@/layouts/_seo';
import { LongArrowIcon } from '@/components/icons/long-arrow-icon';
import client from '@/data/client';
import { useMutation } from '@tanstack/react-query';
import CartCheckout from '@/components/cart/cart-checkout';
import { useMe } from '@/data/user';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticProps } from 'next';
import { toast } from 'react-hot-toast';
import SavedAddressSelector from '@/components/checkout/SavedAddressSelector';
import { UserAddress } from '@/data/user-addresses';
import { trackBeginCheckout, trackCheckoutVerify } from '@/lib/metrika';

const CheckoutPage: NextPageWithLayout = () => {
  const router = useRouter();
  const { me } = useMe();
  const currentUser = me as any;
  const { t } = useTranslation('common');
  const {
    items,
    total,
    totalItems,
    isEmpty,
    setVerifiedResponse,
    verifiedResponse,
    resetCart, // функция очистки корзины
  } = useCart();
  const { price: totalPrice } = usePrice({
    amount: total,
  });
  const { mutate, isLoading } = useMutation(client.orders.verify, {
    onSuccess: (res) => {
      setVerifiedResponse(res);
    },
    onError: (error: any) => {
      const {
        response: { data },
      }: any = error ?? {};
      toast.error(data?.message);
    },
  });
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.profile?.contact || '');
  const [address, setAddress] = useState(currentUser?.adres || '');
  const [note, setNote] = useState('');
  const [selectedAddress, setSelectedAddress] = useState<UserAddress | null>(null);
  const [deliveryType, setDeliveryType] = useState<'pvz' | 'courier'>('pvz');
  const isDigitalOnly = items.length > 0 && items.every((item: any) => item.is_digital === true);
  const checkoutTrackedRef = useRef(false);
  
  // Используем только локальное состояние телефона
  const finalPhone = phone;

  useEffect(() => {
    if (!checkoutTrackedRef.current && !isEmpty && items.length > 0) {
      checkoutTrackedRef.current = true;
      trackBeginCheckout(items, total);
    }
  }, [isEmpty, items, total]);

  // Отладочная информация
  console.log('Checkout debug:', {
    isEmpty,
    verifiedResponse: !!verifiedResponse,
    verifiedResponseData: verifiedResponse,
    selectedAddress,
    deliveryType,
    finalPhone,
    name,
    email
  });
  function verify() {
    // Простая проверка основных полей
    if (!name || !email) {
      toast.error('Заполните имя и email');
      return;
    }

    // Подготавливаем базовые данные (без ПВЗ, так как они будут в CartCheckout)
    const shippingAddress = {
      name,
      email,
      phone: finalPhone,
      address: isDigitalOnly ? 'Цифровая доставка' : deliveryType === 'courier' ? address : '',
      comment: note,
      delivery_type: isDigitalOnly ? 'digital' : deliveryType,
    };

    trackCheckoutVerify(items, total);

    mutate({
      amount: total,
      products: items.map((item: any) => ({
        product_id: item.id,
        order_quantity: item.quantity,
        unit_price: item.price,
        subtotal: item.price * item.quantity,
        payment_method: item.payment_method,
      })),
      shipping_address: shippingAddress,
      payment_gateway: 'tinkoff',
    } as any);
  }
  return (
    <>
      <Seo title="Checkout" description="Sancan.ru - вдохновляйся и покупай. Сервис авторских брендов." url={routes?.checkout} />
      <div className="sancan-ozon-container grid h-full w-full gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-8">
        {/* Форма с инпутами - ВСЕГДА отображается */}
        <form className="sancan-ozon-section mb-4 md:mb-5 3xl:mb-6" onSubmit={e => e.preventDefault()}>
          <h1 className="mb-2 text-3xl font-extrabold text-ozon-text">Оформление заказа</h1>
          <p className="mb-6 text-sm text-ozon-muted">
            {isDigitalOnly ? 'Заполните контактные данные для электронной выдачи.' : 'Заполните контактные данные и выберите доставку.'}
          </p>
          <h2 className="flex items-center justify-between border-b border-ozon-border pb-4 text-lg font-bold text-ozon-text">
            Контактные данные
          </h2>
          <div className="px-5 py-4 sm:py-6 sm:px-7">
            <CInput label="Имя и Фамилия" value={name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)} required />
          </div>
          <div className="px-5 py-4 sm:py-6 sm:px-7">
            <CInput label="Email" value={email} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} required />
          </div>
          {isDigitalOnly ? (
            <div className="mx-5 my-4 rounded-xl bg-blue-50 p-4 text-sm text-ozon-blue sm:mx-7">
              Цифровой заказ появится в личном кабинете после подтверждённой оплаты. Адрес доставки не требуется.
            </div>
          ) : <>
          <div className="px-5 py-4 sm:py-6 sm:px-7">
            <label className="block mb-3 text-sm font-medium">Тип доставки</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="deliveryType"
                  value="pvz"
                  checked={deliveryType === 'pvz'}
                  onChange={(e) => setDeliveryType(e.target.value as 'pvz' | 'courier')}
                  className="mr-2"
                />
                Самовывоз из ПВЗ
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="deliveryType"
                  value="courier"
                  checked={deliveryType === 'courier'}
                  onChange={(e) => setDeliveryType(e.target.value as 'pvz' | 'courier')}
                  className="mr-2"
                />
                Курьером
              </label>
            </div>
          </div>

          {/* Выбор ПВЗ или адреса */}
          {deliveryType === 'pvz' ? (
            <div className="px-5 py-4 sm:py-6 sm:px-7">
              <label className="block mb-3 text-sm font-medium">Пункт выдачи заказов</label>
              <SavedAddressSelector
                selectedAddress={selectedAddress}
                onSelectAddress={setSelectedAddress}
              />
            </div>
          ) : (
            <div className="px-5 py-4 sm:py-6 sm:px-7">
              <CInput label="Адрес доставки" value={address} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAddress(e.target.value)} required />
            </div>
          )}
          </>}
          <div className="px-5 py-4 sm:py-6 sm:px-7">
            <label className="block mb-2">Телефон</label>
            <PhoneInput className="w-full" defaultValue={phone} />
          </div>
          <div className="px-5 py-4 sm:py-6 sm:px-7">
            <CTextArea label="Комментарий к заказу" value={note} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)} />
          </div>
        </form>
        {/* Блок с товарами */}
        <div className="sancan-ozon-section h-fit lg:sticky lg:top-[92px]">
          <h2 className="flex items-center justify-between border-b border-ozon-border pb-4 text-lg font-bold text-ozon-text">
            Ваш заказ
            <span className="font-normal text-ozon-muted">({totalItems})</span>
          </h2>
          <div className="px-5 pt-9 sm:px-7 sm:pt-11">
            {!isEmpty ? (
              <CartItemList className="pl-3" />
            ) : (
              <>
                <CartEmpty />
                <div className="sticky bottom-11 z-[5] mt-10 border-t border-light-400 bg-light pt-6 pb-7 dark:border-dark-400 dark:bg-dark-250 sm:bottom-0 sm:mt-12 sm:pt-8 sm:pb-9">
                  <Button
                    onClick={() => router.push(routes.home)}
                    className="w-full md:h-[50px] md:text-sm"
                  >
                    <LongArrowIcon className="h-4 w-4" />
                    {t('404-back-home')}
                  </Button>
                </div>
              </>
            )}

            {/* Кнопка "Проверить доступность" - всегда отображается если нет verifiedResponse */}
            {!Boolean(verifiedResponse) && (
              <div className="sticky bottom-11 z-[5] mt-10 border-t border-light-400 bg-light pt-6 pb-7 dark:border-dark-400 dark:bg-dark-250 sm:bottom-0 sm:mt-12 sm:pt-8 sm:pb-9">
                <div className="mb-6 flex flex-col gap-3 text-dark dark:text-light sm:mb-7">
                  <div className="flex justify-between">
                    <p>{t('text-subtotal')}</p>
                    <strong className="font-semibold">{totalPrice}</strong>
                  </div>
                  <div className="flex justify-between">
                    <p>{t('text-tax')}</p>
                    <strong className="font-semibold">
                      {t('text-calculated-checkout')}
                    </strong>
                  </div>
                </div>
                <Button
                  className="w-full md:h-[50px] md:text-sm"
                  onClick={verify}
                  isLoading={isLoading}
                >
                  {t('text-check-availability')}
                </Button>
              </div>
            )}
            {/* CartCheckout только после verifiedResponse */}
            {Boolean(verifiedResponse) && (
              <CartCheckout
                name={name}
                email={email}
                phone={finalPhone}
                address={address}
                note={note}
                clearCart={resetCart}
                selectedAddress={selectedAddress}
                deliveryType={deliveryType}
                isDigitalOnly={isDigitalOnly}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
};

CheckoutPage.authorization = true;
CheckoutPage.getLayout = function getLayout(page: React.ReactNode) {
  return <GeneralLayout>{page}</GeneralLayout>;
};

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale!, ['common'])),
    },
    revalidate: 60, // In seconds
  };
};

export default CheckoutPage;
