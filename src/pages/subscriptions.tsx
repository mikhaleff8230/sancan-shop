import { useState } from 'react';
import type { GetStaticProps } from 'next';
import type { NextPageWithLayout } from '@/types';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, ExternalLink, Headphones, KeyRound, ShoppingCart } from 'lucide-react';
import DashboardLayout from '@/layouts/_dashboard';
import Button from '@/components/ui/button';
import Image from '@/components/ui/image';
import Link from '@/components/ui/link';
import routes from '@/config/routes';
import {
  DigitalSubscription,
  useDigitalSubscriptions,
} from '@/data/subscription';

const statusLabels: Record<DigitalSubscription['status'], string> = {
  pending_activation: 'Ожидает подключения',
  active: 'Активна',
  expired: 'Срок в SANCAN истёк',
  suspended: 'Приостановлена',
  revoked: 'Ссылка отозвана',
  cancelled: 'Отменена',
};

function formatDate(value: string) {
  return dayjs(value).format('DD.MM.YYYY HH:mm');
}

function SubscriptionCard({ subscription }: { subscription: DigitalSubscription }) {
  const [showQr, setShowQr] = useState(false);
  const url = subscription.public_url;
  const name = subscription.product?.name || 'Подписка SANCAN';
  const image = subscription.product?.image;
  const imageUrl =
    typeof image === 'string' ? image : image?.thumbnail || image?.original;
  const renewalProduct = ['expired', 'revoked', 'cancelled'].includes(subscription.status)
    ? subscription.product
    : null;
  const dates = [
    { label: 'Покупка', value: subscription.purchased_at },
    { label: 'Активация', value: subscription.activated_at },
    { label: 'Начало срока', value: subscription.starts_at },
    { label: 'Действует до', value: subscription.expires_at },
  ];

  const copyUrl = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Ссылка подписки скопирована');
    } catch {
      toast.error('Не удалось скопировать ссылку. Выделите и скопируйте её вручную.');
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-light-400 bg-white shadow-sm dark:border-dark-400 dark:bg-dark-300">
      <div className="flex flex-col gap-5 p-5 md:flex-row md:p-6">
        <div className="relative flex h-28 w-full flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-light-300 dark:bg-dark-400 md:w-40">
          {imageUrl ? (
            <Image src={imageUrl} alt={name} fill className="object-cover" />
          ) : (
            <KeyRound className="h-10 w-10 text-ozon-blue" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-dark dark:text-light">{name}</h2>
              {subscription.order?.tracking_number && (
                <p className="mt-1 text-sm text-light-900">Заказ № {subscription.order.tracking_number}</p>
              )}
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-ozon-blue dark:bg-blue-950/40">
              {url && subscription.status === 'pending_activation' ? 'Можно подключаться' : statusLabels[subscription.status]}
            </span>
          </div>

          {dates.some(({ value }) => value) && (
            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm">
              {dates.map(({ label, value }) => value && <Info key={label} label={label} value={formatDate(value)} />)}
            </dl>
          )}

          {subscription.product?.instructions && (
            <div className="mt-4 rounded-xl bg-light-200 p-4 text-sm leading-6 text-dark dark:bg-dark-400 dark:text-light">
              {subscription.product.instructions}
            </div>
          )}

          {url ? (
            <div className="ym-hide-content">
              <div className="mt-5 rounded-xl bg-light-100 p-4 dark:bg-dark-400">
                <h3 className="text-sm font-semibold text-dark dark:text-light">Как подключиться в Happ</h3>
                <p className="mt-1 text-sm text-dark dark:text-light">
                  Скопируйте ссылку, добавьте её в Happ и нажмите «Подключиться».
                </p>
                <a href="https://github.com/Happ-proxy/happ-desktop" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ozon-blue hover:underline">
                  <ExternalLink className="h-4 w-4" /> Скачать Happ
                </a>
              </div>
              <div className="mt-5 flex min-w-0 items-center gap-2 rounded-xl border border-light-400 bg-light-100 p-2 dark:border-dark-500 dark:bg-dark-400">
                <code className="min-w-0 flex-1 break-all px-2 text-xs">{url}</code>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={copyUrl} className="inline-flex items-center gap-2 rounded-lg bg-ozon-blue px-4 py-2.5 text-sm font-semibold text-white">
                  <Copy className="h-4 w-4" /> Скопировать ссылку
                </button>
                <button onClick={() => setShowQr((value) => !value)} className="rounded-lg border border-light-500 px-4 py-2.5 text-sm font-semibold dark:border-dark-500">
                  {showQr ? 'Скрыть QR' : 'Показать QR'}
                </button>
                <Link href={routes.chat} className="inline-flex items-center gap-2 rounded-lg border border-light-500 px-4 py-2.5 text-sm font-semibold dark:border-dark-500">
                  <Headphones className="h-4 w-4" /> Поддержка
                </Link>
              </div>
              {showQr && (
                <div className="mt-4 inline-flex flex-col items-center rounded-xl border border-light-400 bg-white p-4 dark:border-dark-500">
                  <QRCodeSVG value={url} size={180} level="M" includeMargin />
                  <p className="mt-2 max-w-[220px] text-center text-xs text-light-900">
                    Отсканируйте QR-код в Happ на устройстве, которое хотите подключить.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {renewalProduct ? (
                <Link href={routes.productUrl(renewalProduct.slug, renewalProduct.id)} className="inline-flex items-center gap-2 rounded-lg border border-light-500 px-4 py-2.5 text-sm font-semibold dark:border-dark-500">
                  <ShoppingCart className="h-4 w-4" /> Купить новый период
                </Link>
              ) : (
                <p className="text-sm text-light-900">Ссылка пока недоступна.</p>
              )}
              <Link href={routes.chat} className="inline-flex items-center gap-2 rounded-lg border border-light-500 px-4 py-2.5 text-sm font-semibold dark:border-dark-500">
                <Headphones className="h-4 w-4" /> Поддержка
              </Link>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-light-900">{label}</dt>
      <dd className="mt-1 font-medium text-dark dark:text-light">{value}</dd>
    </div>
  );
}

const SubscriptionsPage: NextPageWithLayout = () => {
  const { subscriptions, isLoading, error, hasNextPage, loadMore, isFetchingNextPage } =
    useDigitalSubscriptions();

  return (
    <div className="flex min-h-full flex-col">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-dark dark:text-light">Мои подписки</h1>
      </div>

      {isLoading && <p className="py-12 text-center text-light-900">Загрузка подписок…</p>}
      {error && <p className="rounded-xl bg-red-50 p-4 text-red-700">Не удалось загрузить подписки.</p>}
      {!isLoading && !error && subscriptions.length === 0 && (
        <div className="rounded-2xl border border-dashed border-light-500 p-12 text-center dark:border-dark-500">
          <KeyRound className="mx-auto h-10 w-10 text-light-900" />
          <h2 className="mt-4 text-lg font-semibold">Подписок пока нет</h2>
          <p className="mt-2 text-sm text-light-900">После оплаты цифровая подписка появится здесь автоматически.</p>
        </div>
      )}
      <div className="space-y-5">
        {subscriptions.map((subscription) => (
          <SubscriptionCard key={subscription.id} subscription={subscription} />
        ))}
      </div>
      {hasNextPage && (
        <div className="mt-8 text-center">
          <Button onClick={() => loadMore()} isLoading={isFetchingNextPage}>Показать ещё</Button>
        </div>
      )}
    </div>
  );
};

SubscriptionsPage.authorization = true;
SubscriptionsPage.getLayout = (page) => <DashboardLayout>{page}</DashboardLayout>;

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale!, ['common'])),
  },
});

export default SubscriptionsPage;
