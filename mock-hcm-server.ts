import express from 'express';
import type { Request, Response } from 'express';

type BalanceRecord = {
  employeeId: string;
  locationId: string;
  balanceDays: number;
};

const app = express();
const port = 4000;
const randomFailureEnabled = 'false';

const balances = new Map<string, BalanceRecord>([
  [
    'E1:L1',
    {
      employeeId: 'E1',
      locationId: 'L1',
      balanceDays: 10,
    },
  ],
  [
    'E2:L1',
    {
      employeeId: 'E2',
      locationId: 'L1',
      balanceDays: 5,
    },
  ],
  [
    'E3:L2',
    {
      employeeId: 'E3',
      locationId: 'L2',
      balanceDays: 15,
    },
  ],
]);

app.use(express.json());

app.use((_request: Request, response: Response, next) => {
  if (randomFailureEnabled && Math.random() < 0.2) {
    return response.status(503).json({
      success: false,
      error: 'Random HCM failure',
    });
  }

  next();
});

app.post('/apply-timeoff', (request: Request, response: Response) => {
  const { employeeId, locationId, days } = request.body as {
    employeeId?: string;
    locationId?: string;
    days: number;
  };

  if (
    typeof employeeId !== 'string' ||
    typeof locationId !== 'string' ||
    !Number.isInteger(days) ||
    days <= 0
  ) {
    return response.status(400).json({
      success: false,
      error: 'Invalid request payload',
    });
  }

  const key = `${employeeId}:${locationId}`;
  const balance = balances.get(key);

  if (!balance || balance.balanceDays < days) {
    return response.status(409).json({
      success: false,
      error: 'Insufficient balance',
    });
  }

  balance.balanceDays -= days;
  balances.set(key, balance);

  return response.status(200).json({
    success: true,
    data: {
      employeeId,
      locationId,
      days,
      remainingBalance: balance.balanceDays,
    },
  });
});

app.get('/balances', (_request: Request, response: Response) => {
  return response.status(200).json({
    success: true,
    data: Array.from(balances.values()),
  });
});

app.listen(port, () => {
  console.log(`Mock HCM server running on http://localhost:${port}`);
});
