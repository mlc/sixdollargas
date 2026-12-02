import { AttributeValue, paginateScan } from '@aws-sdk/client-dynamodb';
import type {
  APIGatewayProxyHandlerV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { dynamo } from './aws';

import { TableName } from './config';
import { sha256 } from './hash';
import formatDate from './httpDate';

interface Item {
  date: string;
  price: number;
}

const unmarshall = ({
  price,
  date,
}: Record<string, AttributeValue>): Item[] => {
  if (typeof date?.S === 'string' && typeof price?.N === 'string') {
    return [
      {
        date: date.S,
        price: parseFloat(price.N),
      },
    ];
  } else {
    return [];
  }
};

const getStats: APIGatewayProxyHandlerV2 =
  async (): Promise<APIGatewayProxyStructuredResultV2> => {
    const pages: Item[][] = [];
    let capacity = 0;

    for await (const response of paginateScan(
      { client: dynamo },
      { TableName, ReturnConsumedCapacity: 'TOTAL' }
    )) {
      capacity += response.ConsumedCapacity?.CapacityUnits ?? 0;
      if (response.Items && response.Items.length > 0) {
        pages.push(response.Items.flatMap(unmarshall));
      }
    }

    const data = pages.flat();
    const maxDate = data.reduce(
      (acc, { date }) => (date > acc ? date : acc),
      ''
    );
    const body = JSON.stringify(data);

    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'cache-control': 'public',
      etag: `"${sha256(body)}"`,
      'x-consumed-capacity': String(capacity),
    };
    if (maxDate) {
      const parsed = Temporal.Instant.from(maxDate);
      headers['last-modified'] = formatDate(parsed.add({ seconds: 1 }));
      headers.expires = formatDate(parsed.add({ hours: 24 }));
    }
    return {
      statusCode: 200,
      headers,
      body,
    };
  };

export default getStats;
