import { useInfiniteQuery } from '@tanstack/react-query';
import { API_ENDPOINTS } from '@/data/client/endpoints';
import { HttpClient } from '@/data/client/http-client';

export type DigitalSubscription = {
  id: number;
  status: 'pending_activation' | 'active' | 'expired' | 'suspended' | 'revoked' | 'cancelled';
  purchased_at?: string | null;
  starts_at?: string | null;
  activated_at?: string | null;
  expires_at?: string | null;
  client_uid?: string | null;
  public_url?: string | null;
  order?: { id: number; tracking_number: string } | null;
  product?: {
    id: number;
    name: string;
    slug: string;
    image?: { original?: string; thumbnail?: string } | string | null;
    instructions?: string | null;
  } | null;
};

type SubscriptionPage = {
  data: DigitalSubscription[];
  current_page: number;
  last_page: number;
};

export function useDigitalSubscriptions(limit = 20) {
  const query = useInfiniteQuery<SubscriptionPage, Error>(
    [API_ENDPOINTS.MY_SUBSCRIPTIONS, limit],
    ({ pageParam = 1 }) =>
      HttpClient.get<SubscriptionPage>(API_ENDPOINTS.MY_SUBSCRIPTIONS, {
        page: pageParam,
        limit,
      }),
    {
      getNextPageParam: (page) =>
        page.current_page < page.last_page ? page.current_page + 1 : undefined,
    }
  );

  return {
    ...query,
    subscriptions: query.data?.pages.flatMap((page) => page.data) ?? [],
    loadMore: query.fetchNextPage,
  };
}
