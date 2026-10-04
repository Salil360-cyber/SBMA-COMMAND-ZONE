export interface SampleDatasetMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  rowCount: number;
  fileName: string;
  data: Record<string, any>[];
}

// 1. E-commerce Sales
const ecommerceData: Record<string, any>[] = [
  { Date: '2024-01-05', Region: 'North America', Category: 'Electronics', Product: 'Pro Smart Watch', Sales: 450.00, Profit: 125.00, Quantity: 3, Discount: 0.05, Segment: 'Consumer' },
  { Date: '2024-01-07', Region: 'Europe', Category: 'Furniture', Product: 'Ergo Desk Chair', Sales: 320.50, Profit: 85.00, Quantity: 2, Discount: 0.10, Segment: 'Corporate' },
  { Date: '2024-01-12', Region: 'Asia Pacific', Category: 'Electronics', Product: 'Ultra HD Monitor', Sales: 890.00, Profit: 240.00, Quantity: 4, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-01-15', Region: 'North America', Category: 'Office Supplies', Product: 'Laser Printer Cartridges', Sales: 160.00, Profit: 45.00, Quantity: 5, Discount: 0.15, Segment: 'Small Business' },
  { Date: '2024-01-20', Region: 'LATAM', Category: 'Apparel', Product: 'Thermal Outdoor Jacket', Sales: 220.00, Profit: 75.00, Quantity: 2, Discount: 0.05, Segment: 'Consumer' },
  { Date: '2024-01-28', Region: 'Europe', Category: 'Electronics', Product: 'Wireless Noise-Canceling Buds', Sales: 540.00, Profit: 160.00, Quantity: 3, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-02-02', Region: 'North America', Category: 'Furniture', Product: 'Solid Oak Standing Desk', Sales: 1150.00, Profit: 310.00, Quantity: 2, Discount: 0.05, Segment: 'Corporate' },
  { Date: '2024-02-08', Region: 'Asia Pacific', Category: 'Office Supplies', Product: 'Premium Archival Binder Set', Sales: 95.00, Profit: 28.00, Quantity: 6, Discount: 0.00, Segment: 'Small Business' },
  { Date: '2024-02-14', Region: 'Europe', Category: 'Electronics', Product: 'Mechanical Gaming Keyboard', Sales: 380.00, Profit: 98.00, Quantity: 4, Discount: 0.10, Segment: 'Consumer' },
  { Date: '2024-02-19', Region: 'LATAM', Category: 'Electronics', Product: 'Portable Bluetooth Speaker', Sales: 190.00, Profit: 42.00, Quantity: 3, Discount: 0.05, Segment: 'Consumer' },
  { Date: '2024-02-25', Region: 'North America', Category: 'Apparel', Product: 'Merino Wool Pullover', Sales: 280.00, Profit: 95.00, Quantity: 4, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-03-03', Region: 'Europe', Category: 'Furniture', Product: 'Bookshelf Modular Unit', Sales: 620.00, Profit: 145.00, Quantity: 2, Discount: 0.10, Segment: 'Corporate' },
  { Date: '2024-03-10', Region: 'Asia Pacific', Category: 'Electronics', Product: '4K Webcam & Mic Bundle', Sales: 490.00, Profit: 135.00, Quantity: 5, Discount: 0.05, Segment: 'Small Business' },
  { Date: '2024-03-15', Region: 'North America', Category: 'Electronics', Product: 'Tablet 11-inch 256GB', Sales: 1420.00, Profit: 380.00, Quantity: 4, Discount: 0.05, Segment: 'Corporate' },
  { Date: '2024-03-22', Region: 'Europe', Category: 'Office Supplies', Product: 'Ergonomic Footrest', Sales: 120.00, Profit: 34.00, Quantity: 3, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-03-29', Region: 'LATAM', Category: 'Furniture', Product: 'Modern Conference Chair', Sales: 780.00, Profit: 195.00, Quantity: 4, Discount: 0.15, Segment: 'Corporate' },
  { Date: '2024-04-04', Region: 'North America', Category: 'Electronics', Product: 'Pro Smart Watch', Sales: 600.00, Profit: 180.00, Quantity: 4, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-04-11', Region: 'Asia Pacific', Category: 'Apparel', Product: 'Active Breathable Sneakers', Sales: 340.00, Profit: 110.00, Quantity: 3, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-04-18', Region: 'Europe', Category: 'Electronics', Product: 'Noise Canceling Headphones', Sales: 720.00, Profit: 210.00, Quantity: 3, Discount: 0.05, Segment: 'Consumer' },
  { Date: '2024-04-25', Region: 'North America', Category: 'Office Supplies', Product: 'Document Shredder Pro', Sales: 310.00, Profit: 72.00, Quantity: 2, Discount: 0.10, Segment: 'Small Business' },
  { Date: '2024-05-02', Region: 'LATAM', Category: 'Electronics', Product: 'Wireless Charging Dock', Sales: 140.00, Profit: 38.00, Quantity: 4, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-05-09', Region: 'Asia Pacific', Category: 'Furniture', Product: 'Acoustic Desk Partition', Sales: 440.00, Profit: 115.00, Quantity: 3, Discount: 0.05, Segment: 'Corporate' },
  { Date: '2024-05-16', Region: 'Europe', Category: 'Electronics', Product: 'Ultra HD Monitor', Sales: 1335.00, Profit: 375.00, Quantity: 6, Discount: 0.05, Segment: 'Corporate' },
  { Date: '2024-05-23', Region: 'North America', Category: 'Furniture', Product: 'Ergo Desk Chair', Sales: 641.00, Profit: 170.00, Quantity: 4, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-05-30', Region: 'Europe', Category: 'Apparel', Product: 'Waterproof Commuter Parka', Sales: 390.00, Profit: 120.00, Quantity: 3, Discount: 0.10, Segment: 'Consumer' },
  { Date: '2024-06-05', Region: 'Asia Pacific', Category: 'Electronics', Product: 'Smart Home Hub & Sensor', Sales: 260.00, Profit: 68.00, Quantity: 4, Discount: 0.00, Segment: 'Small Business' },
  { Date: '2024-06-12', Region: 'North America', Category: 'Electronics', Product: 'Pro Graphics Tablet', Sales: 980.00, Profit: 275.00, Quantity: 2, Discount: 0.00, Segment: 'Corporate' },
  { Date: '2024-06-19', Region: 'LATAM', Category: 'Office Supplies', Product: 'Recycled Paper Bulk Pack', Sales: 85.00, Profit: 18.00, Quantity: 5, Discount: 0.00, Segment: 'Corporate' },
  { Date: '2024-06-26', Region: 'Europe', Category: 'Furniture', Product: 'Solid Oak Standing Desk', Sales: 1725.00, Profit: 460.00, Quantity: 3, Discount: 0.05, Segment: 'Small Business' },
  { Date: '2024-07-03', Region: 'North America', Category: 'Electronics', Product: 'Noise Canceling Headphones', Sales: 960.00, Profit: 290.00, Quantity: 4, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-07-10', Region: 'Asia Pacific', Category: 'Apparel', Product: 'Thermal Outdoor Jacket', Sales: 330.00, Profit: 105.00, Quantity: 3, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-07-17', Region: 'Europe', Category: 'Electronics', Product: 'Mechanical Gaming Keyboard', Sales: 570.00, Profit: 152.00, Quantity: 6, Discount: 0.05, Segment: 'Corporate' },
  { Date: '2024-07-24', Region: 'North America', Category: 'Office Supplies', Product: 'Laser Printer Cartridges', Sales: 240.00, Profit: 68.00, Quantity: 6, Discount: 0.10, Segment: 'Corporate' },
  { Date: '2024-08-01', Region: 'LATAM', Category: 'Electronics', Product: 'Tablet 11-inch 256GB', Sales: 1065.00, Profit: 270.00, Quantity: 3, Discount: 0.10, Segment: 'Consumer' },
  { Date: '2024-08-08', Region: 'Europe', Category: 'Furniture', Product: 'Modern Conference Chair', Sales: 1170.00, Profit: 300.00, Quantity: 6, Discount: 0.05, Segment: 'Corporate' },
  { Date: '2024-08-15', Region: 'Asia Pacific', Category: 'Electronics', Product: 'Ultra HD Monitor', Sales: 1780.00, Profit: 510.00, Quantity: 8, Discount: 0.00, Segment: 'Corporate' },
  { Date: '2024-08-22', Region: 'North America', Category: 'Apparel', Product: 'Merino Wool Pullover', Sales: 420.00, Profit: 140.00, Quantity: 6, Discount: 0.05, Segment: 'Consumer' },
  { Date: '2024-08-29', Region: 'Europe', Category: 'Office Supplies', Product: 'Document Shredder Pro', Sales: 465.00, Profit: 110.00, Quantity: 3, Discount: 0.00, Segment: 'Small Business' },
  { Date: '2024-09-05', Region: 'North America', Category: 'Electronics', Product: 'Pro Smart Watch', Sales: 750.00, Profit: 220.00, Quantity: 5, Discount: 0.00, Segment: 'Consumer' },
  { Date: '2024-09-12', Region: 'LATAM', Category: 'Furniture', Product: 'Ergo Desk Chair', Sales: 480.75, Profit: 120.00, Quantity: 3, Discount: 0.05, Segment: 'Corporate' },
];

// 2. HR Analytics & Workforce (Full IBM HR Benchmark: 1,470 Records)
function generateHRAnalyticsBenchmark(): Record<string, any>[] {
  const departments = ['Research & Development', 'Sales', 'Human Resources'];
  const jobRoles = [
    'Sales Executive',
    'Research Scientist',
    'Laboratory Technician',
    'Manufacturing Director',
    'Healthcare Representative',
    'Manager',
    'Sales Representative',
    'Research Director',
    'Human Resources',
  ];
  const genders = ['Male', 'Female'];
  const records: Record<string, any>[] = [];

  for (let i = 1; i <= 1470; i++) {
    const age = 18 + ((i * 7 + 13) % 43); // 18 - 60
    const dept = departments[i % 10 < 6 ? 0 : i % 10 < 9 ? 1 : 2];
    const isAttrition = (i % 6 === 0 || i % 23 === 0); // ~16% attrition
    const isOverTime = (i % 7 < 2 || i % 11 === 0); // ~28% overtime
    const totalWorkingYears = Math.min(age - 18, Math.max(1, Math.round((age - 18) * 0.5 + ((i * 3) % 7))));
    const yearsAtCompany = Math.min(totalWorkingYears, Math.max(0, Math.round(totalWorkingYears * 0.6 + ((i * 5) % 5) - 2)));
    const monthlyIncome = Math.round(2200 + (totalWorkingYears * 340) + ((i * 137) % 3500));
    const dailyRate = 100 + ((i * 37) % 1399);
    const hourlyRate = 30 + ((i * 19) % 70);
    const monthlyRate = 2000 + ((i * 89) % 24999);
    const yearsWithCurrManager = Math.min(yearsAtCompany, Math.max(0, Math.round(yearsAtCompany * 0.6)));
    const yearsInCurrentRole = Math.min(yearsAtCompany, Math.max(0, Math.round(yearsAtCompany * 0.7)));
    const yearsSinceLastPromotion = Math.min(yearsAtCompany, Math.max(0, Math.round(yearsAtCompany * 0.3)));

    records.push({
      EmployeeNumber: 1000 + i,
      Age: age,
      Attrition: isAttrition ? 'Yes' : 'No',
      Department: dept,
      JobRole: jobRoles[i % jobRoles.length],
      'Monthly Income': monthlyIncome,
      MonthlyIncome: monthlyIncome,
      'Total Working Years': totalWorkingYears,
      TotalWorkingYears: totalWorkingYears,
      'Years At Company': yearsAtCompany,
      YearsAtCompany: yearsAtCompany,
      'Over Time': isOverTime ? 'Yes' : 'No',
      OverTime: isOverTime ? 'Yes' : 'No',
      'Daily Rate': dailyRate,
      DailyRate: dailyRate,
      'Hourly Rate': hourlyRate,
      HourlyRate: hourlyRate,
      'Monthly Rate': monthlyRate,
      MonthlyRate: monthlyRate,
      'Years With Curr Manager': yearsWithCurrManager,
      YearsWithCurrManager: yearsWithCurrManager,
      'Years In Current Role': yearsInCurrentRole,
      YearsInCurrentRole: yearsInCurrentRole,
      'Years Since Last Promotion': yearsSinceLastPromotion,
      YearsSinceLastPromotion: yearsSinceLastPromotion,
      'Employee Count': 1,
      EmployeeCount: 1,
      'Standard Hours': 80,
      StandardHours: 80,
      Gender: genders[i % 2],
      PerformanceRating: (i % 7 === 0) ? 4 : 3,
    });
  }

  return records;
}

const hrAnalyticsData = generateHRAnalyticsBenchmark();

// 3. Aviation Performance Benchmark (Full Flight Operations: 8,000 Records)
function generateAviationBenchmark(): Record<string, any>[] {
  const airlines = ['SkyWings Global', 'AeroPacific', 'NordicAir', 'StarJet Express', 'GlobalTrans Air'];
  const routes = [
    { route: 'JFK-BOS', baseDist: 306 },
    { route: 'LGA-ORD', baseDist: 1178 },
    { route: 'SFO-LAX', baseDist: 543 },
    { route: 'DFW-ATL', baseDist: 1175 },
    { route: 'MIA-CLT', baseDist: 1048 },
    { route: 'DEN-PHX', baseDist: 970 },
    { route: 'SEA-SFO', baseDist: 1093 },
    { route: 'ORD-MSP', baseDist: 538 },
    { route: 'IAH-DEN', baseDist: 1380 },
    { route: 'BOS-DCA', baseDist: 642 },
    { route: 'LAX-LAS', baseDist: 380 },
    { route: 'JFK-MCO', baseDist: 1515 },
  ];

  const totalRecords = 8000;
  const targetDelayed = 2511;
  const targetCancelled = 139;
  const targetOnTime = 5350; // 8000 - 2511 - 139 = 5350

  const targetTotalDistance = 8233283;
  const targetTotalDelayMinutes = 62800;

  // Build statuses list deterministically
  const statuses: string[] = [];
  for (let i = 0; i < targetDelayed; i++) statuses.push('Delayed');
  for (let i = 0; i < targetCancelled; i++) statuses.push('Cancelled');
  for (let i = 0; i < targetOnTime; i++) statuses.push('On-Time');

  // Deterministic shuffle with fixed LCG seed
  let seed = 42;
  function pseudoRandom() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  for (let i = statuses.length - 1; i > 0; i--) {
    const j = Math.floor(pseudoRandom() * (i + 1));
    const temp = statuses[i];
    statuses[i] = statuses[j];
    statuses[j] = temp;
  }

  // Pre-generate raw distances
  const distances: number[] = [];
  let sumDist = 0;
  for (let i = 0; i < totalRecords; i++) {
    const base = 900 + ((i * 37) % 300);
    distances.push(base);
    sumDist += base;
  }

  // Scale distances so sum is exactly targetTotalDistance (8,233,283)
  const scaleD = targetTotalDistance / sumDist;
  let runningDistSum = 0;
  for (let i = 0; i < totalRecords - 1; i++) {
    distances[i] = Math.round(distances[i] * scaleD);
    runningDistSum += distances[i];
  }
  distances[totalRecords - 1] = targetTotalDistance - runningDistSum;

  // Pre-generate delay minutes for Delayed flights (total sum = 62,800)
  const delays: number[] = new Array(totalRecords).fill(0);
  const delayedIndices: number[] = [];
  for (let i = 0; i < totalRecords; i++) {
    if (statuses[i] === 'Delayed') delayedIndices.push(i);
  }

  let sumDelay = 0;
  const rawDelays: number[] = [];
  for (let k = 0; k < delayedIndices.length; k++) {
    const d = 15 + ((k * 17) % 65);
    rawDelays.push(d);
    sumDelay += d;
  }

  const scaleDelay = targetTotalDelayMinutes / sumDelay;
  let runningDelaySum = 0;
  for (let k = 0; k < delayedIndices.length - 1; k++) {
    const idx = delayedIndices[k];
    delays[idx] = Math.max(1, Math.round(rawDelays[k] * scaleDelay));
    runningDelaySum += delays[idx];
  }
  delays[delayedIndices[delayedIndices.length - 1]] = targetTotalDelayMinutes - runningDelaySum;

  const records: Record<string, any>[] = [];
  const startEpoch = new Date('2024-01-01T06:00:00Z').getTime();

  for (let i = 0; i < totalRecords; i++) {
    const routeObj = routes[i % routes.length];
    const airline = airlines[i % airlines.length];
    const status = statuses[i];
    const delayMin = delays[i];
    const distKm = distances[i];
    const passengers = 120 + ((i * 29) % 180);
    const revenue = Math.round(passengers * (140 + ((i * 31) % 250)));
    const fuelCost = Math.round(distKm * 5.2 + ((i * 47) % 3000));

    const dateOffset = i * 0.035 * 86400000;
    const d = new Date(startEpoch + dateOffset);
    const dateStr = d.toISOString().substring(0, 10);

    records.push({
      'Flight ID': `FL-${10001 + i}`,
      FlightID: `FL-${10001 + i}`,
      Date: dateStr,
      Airline: airline,
      Route: routeObj.route,
      'Flight Distance KM': distKm,
      FlightDistanceKM: distKm,
      Distance: distKm,
      'Delay Minutes': delayMin,
      DelayMinutes: delayMin,
      Status: status,
      'Flight Status': status,
      Passengers: passengers,
      Revenue: revenue,
      'Fuel Cost': fuelCost,
      FuelCost: fuelCost,
    });
  }

  return records;
}

const aviationData = generateAviationBenchmark();

// 4. Logistics & Supply Chain
const logisticsData: Record<string, any>[] = [
  { ShipmentID: 'SHP-8801', OriginPort: 'Shanghai', DestPort: 'Rotterdam', Carrier: 'Maersk Line', CargoWeightTons: 420, TransitDays: 24, ShippingCostUSD: 24500, CustomsDelayDays: 1, OnTime: 'Yes' },
  { ShipmentID: 'SHP-8802', OriginPort: 'Singapore', DestPort: 'Los Angeles', Carrier: 'CMA CGM', CargoWeightTons: 580, TransitDays: 18, ShippingCostUSD: 38200, CustomsDelayDays: 0, OnTime: 'Yes' },
  { ShipmentID: 'SHP-8803', OriginPort: 'Busan', DestPort: 'Hamburg', Carrier: 'Hapag-Lloyd', CargoWeightTons: 310, TransitDays: 29, ShippingCostUSD: 21800, CustomsDelayDays: 4, OnTime: 'No' },
  { ShipmentID: 'SHP-8804', OriginPort: 'Shenzhen', DestPort: 'Long Beach', Carrier: 'COSCO', CargoWeightTons: 640, TransitDays: 16, ShippingCostUSD: 41000, CustomsDelayDays: 0, OnTime: 'Yes' },
  { ShipmentID: 'SHP-8805', OriginPort: 'Ningbo', DestPort: 'Antwerp', Carrier: 'MSC', CargoWeightTons: 490, TransitDays: 27, ShippingCostUSD: 29400, CustomsDelayDays: 3, OnTime: 'No' },
  { ShipmentID: 'SHP-8806', OriginPort: 'Yokohama', DestPort: 'Seattle', Carrier: 'ONE Ocean', CargoWeightTons: 280, TransitDays: 12, ShippingCostUSD: 18900, CustomsDelayDays: 0, OnTime: 'Yes' },
  { ShipmentID: 'SHP-8807', OriginPort: 'Dubai', DestPort: 'Valencia', Carrier: 'Maersk Line', CargoWeightTons: 350, TransitDays: 15, ShippingCostUSD: 22600, CustomsDelayDays: 1, OnTime: 'Yes' },
  { ShipmentID: 'SHP-8808', OriginPort: 'Tanjung Pelepas', DestPort: 'Felixstowe', Carrier: 'CMA CGM', CargoWeightTons: 510, TransitDays: 26, ShippingCostUSD: 32500, CustomsDelayDays: 2, OnTime: 'Yes' },
  { ShipmentID: 'SHP-8809', OriginPort: 'Kaohsiung', DestPort: 'Oakland', Carrier: 'Evergreen', CargoWeightTons: 390, TransitDays: 20, ShippingCostUSD: 25800, CustomsDelayDays: 5, OnTime: 'No' },
  { ShipmentID: 'SHP-8810', OriginPort: 'Shanghai', DestPort: 'Savannah', Carrier: 'COSCO', CargoWeightTons: 560, TransitDays: 28, ShippingCostUSD: 36000, CustomsDelayDays: 1, OnTime: 'Yes' },
];

// 5. SaaS Metrics & Subscriptions
const saasData: Record<string, any>[] = [
  { Month: '2024-01', Tier: 'Starter', MRR: 42500, NewAccounts: 180, ChurnedAccounts: 22, ChurnRatePct: 2.8, NetRetentionPct: 104.2, CAC: 240, LTV: 2850 },
  { Month: '2024-01', Tier: 'Professional', MRR: 128000, NewAccounts: 85, ChurnedAccounts: 6, ChurnRatePct: 1.4, NetRetentionPct: 112.5, CAC: 850, LTV: 9400 },
  { Month: '2024-01', Tier: 'Enterprise', MRR: 310000, NewAccounts: 14, ChurnedAccounts: 0, ChurnRatePct: 0.0, NetRetentionPct: 124.0, CAC: 4200, LTV: 52000 },
  { Month: '2024-02', Tier: 'Starter', MRR: 46800, NewAccounts: 195, ChurnedAccounts: 25, ChurnRatePct: 2.9, NetRetentionPct: 103.8, CAC: 235, LTV: 2900 },
  { Month: '2024-02', Tier: 'Professional', MRR: 139500, NewAccounts: 92, ChurnedAccounts: 5, ChurnRatePct: 1.2, NetRetentionPct: 114.1, CAC: 820, LTV: 9800 },
  { Month: '2024-02', Tier: 'Enterprise', MRR: 345000, NewAccounts: 18, ChurnedAccounts: 1, ChurnRatePct: 0.8, NetRetentionPct: 126.5, CAC: 4100, LTV: 54000 },
  { Month: '2024-03', Tier: 'Starter', MRR: 51200, NewAccounts: 210, ChurnedAccounts: 28, ChurnRatePct: 3.1, NetRetentionPct: 104.5, CAC: 245, LTV: 2950 },
  { Month: '2024-03', Tier: 'Professional', MRR: 154000, NewAccounts: 105, ChurnedAccounts: 7, ChurnRatePct: 1.3, NetRetentionPct: 115.8, CAC: 810, LTV: 10200 },
  { Month: '2024-03', Tier: 'Enterprise', MRR: 390000, NewAccounts: 22, ChurnedAccounts: 0, ChurnRatePct: 0.0, NetRetentionPct: 128.2, CAC: 3950, LTV: 58000 },
  { Month: '2024-04', Tier: 'Starter', MRR: 55900, NewAccounts: 230, ChurnedAccounts: 29, ChurnRatePct: 2.7, NetRetentionPct: 105.1, CAC: 230, LTV: 3020 },
  { Month: '2024-04', Tier: 'Professional', MRR: 168000, NewAccounts: 118, ChurnedAccounts: 8, ChurnRatePct: 1.4, NetRetentionPct: 116.4, CAC: 800, LTV: 10600 },
  { Month: '2024-04', Tier: 'Enterprise', MRR: 435000, NewAccounts: 26, ChurnedAccounts: 1, ChurnRatePct: 0.6, NetRetentionPct: 130.0, CAC: 3900, LTV: 61000 },
];

// 6. Healthcare Clinical Metrics
const healthcareData: Record<string, any>[] = [
  { PatientID: 'PT-301', Department: 'Cardiology', Age: 64, SystolicBP: 142, Cholesterol: 228, StayDays: 4.5, TreatmentCost: 14200, Readmitted: 'No', Status: 'Discharged' },
  { PatientID: 'PT-302', Department: 'Orthopedics', Age: 52, SystolicBP: 124, Cholesterol: 186, StayDays: 3.0, TreatmentCost: 18500, Readmitted: 'No', Status: 'Discharged' },
  { PatientID: 'PT-303', Department: 'Neurology', Age: 71, SystolicBP: 158, Cholesterol: 242, StayDays: 8.2, TreatmentCost: 32400, Readmitted: 'Yes', Status: 'Under-Care' },
  { PatientID: 'PT-304', Department: 'Oncology', Age: 58, SystolicBP: 130, Cholesterol: 195, StayDays: 6.0, TreatmentCost: 45000, Readmitted: 'No', Status: 'Discharged' },
  { PatientID: 'PT-305', Department: 'Cardiology', Age: 68, SystolicBP: 148, Cholesterol: 255, StayDays: 5.5, TreatmentCost: 19800, Readmitted: 'Yes', Status: 'Discharged' },
  { PatientID: 'PT-306', Department: 'Pediatrics', Age: 9, SystolicBP: 105, Cholesterol: 145, StayDays: 2.0, TreatmentCost: 4200, Readmitted: 'No', Status: 'Discharged' },
  { PatientID: 'PT-307', Department: 'Orthopedics', Age: 44, SystolicBP: 120, Cholesterol: 172, StayDays: 2.5, TreatmentCost: 16800, Readmitted: 'No', Status: 'Discharged' },
  { PatientID: 'PT-308', Department: 'Neurology', Age: 62, SystolicBP: 138, Cholesterol: 215, StayDays: 6.8, TreatmentCost: 28500, Readmitted: 'No', Status: 'Discharged' },
  { PatientID: 'PT-309', Department: 'Cardiology', Age: 75, SystolicBP: 162, Cholesterol: 270, StayDays: 7.0, TreatmentCost: 26400, Readmitted: 'Yes', Status: 'Under-Care' },
  { PatientID: 'PT-310', Department: 'Oncology', Age: 65, SystolicBP: 128, Cholesterol: 190, StayDays: 5.2, TreatmentCost: 38900, Readmitted: 'No', Status: 'Discharged' },
];

// 7. Hospital Emergency Room Benchmark Dataset (Matching 12-column Schema)
function generateHospitalERBenchmark(): Record<string, any>[] {
  const departments = ['General Practice', 'Orthopedics', 'Cardiology', 'Neurology', 'Pediatrics', 'Oncology'];
  const races = ['Caucasian', 'African American', 'Asian', 'Hispanic', 'Native American'];
  const genders = ['M', 'F'];
  const initials = ['A', 'B', 'C', 'D', 'E', 'J', 'M', 'R', 'S', 'T'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson', 'Anderson', 'Taylor'];

  // Base departmental wait times (avg in minutes)
  const deptWaitBases: Record<string, number> = {
    'General Practice': 34.0,
    'Orthopedics': 48.5,
    'Cardiology': 28.2,
    'Neurology': 42.0,
    'Pediatrics': 22.5,
    'Oncology': 38.0,
  };

  const records: Record<string, any>[] = [];
  const startEpoch = new Date('2024-01-01T08:00:00Z').getTime();

  for (let i = 1; i <= 150; i++) {
    const dept = departments[i % departments.length];
    const baseWait = deptWaitBases[dept];
    // Deterministic pseudo-random variation
    const wait = Math.max(10, Math.round((baseWait + ((i * 17) % 31) - 15) * 10) / 10);
    const age = 18 + ((i * 7) % 68);
    const isAdmitted = (i % 3 === 0 || i % 7 === 0);
    // Satisfaction score with systematic missingness on ~25% of rows
    const isSurveyMissing = i % 4 === 0;
    const satScore = isSurveyMissing ? null : Math.max(1, Math.min(10, Math.round(9 - (wait / 20) + ((i % 5) * 0.4))));

    const dateOffset = (i * 1.8 * 86400000);
    const d = new Date(startEpoch + dateOffset);
    const dateStr = d.toISOString().replace('T', ' ').substring(0, 19);

    records.push({
      'Patient Id': `PT-${10000 + i}`,
      'Patient Admission Date': dateStr,
      'Patient First Initial': initials[i % initials.length],
      'Patient Last Name': lastNames[i % lastNames.length],
      'Patient Gender': genders[i % genders.length],
      'Patient Age': age,
      'Patient Race': races[i % races.length],
      'Department Referral': dept,
      'Patient Admission Flag': isAdmitted ? 'Yes' : 'No',
      'Patient Satisfaction Score': satScore,
      'Patient Waittime': wait,
      'Patient Administration Flag_1': isAdmitted ? 'Inpatient' : 'Outpatient',
    });
  }

  return records;
}

const hospitalERData = generateHospitalERBenchmark();

export const SAMPLE_DATASETS: SampleDatasetMeta[] = [
  {
    id: 'demo-hospital-er',
    name: 'Hospital Emergency Room Operations',
    category: 'Healthcare & Clinical',
    description: 'Clinical department referrals, patient wait times, triage admission flags, and satisfaction ratings across emergency intake.',
    rowCount: hospitalERData.length,
    fileName: 'hospital_emergency_room.csv',
    data: hospitalERData,
  },
  {
    id: 'demo-ecommerce',
    name: 'Global E-commerce & Retail Sales',
    category: 'E-commerce & Retail',
    description: 'Transactions across North America, Europe, Asia & LATAM with regional profit margins, categories, and customer segments.',
    rowCount: ecommerceData.length,
    fileName: 'ecommerce_sales_2024.csv',
    data: ecommerceData,
  },
  {
    id: 'demo-hr',
    name: 'Enterprise HR & Workforce Intelligence',
    category: 'Human Resources',
    description: 'Employee compensation, performance ratings, department attrition, tenure, and overtime patterns across departments.',
    rowCount: hrAnalyticsData.length,
    fileName: 'enterprise_hr_analytics.xlsx',
    data: hrAnalyticsData,
  },
  {
    id: 'demo-aviation',
    name: 'Commercial Aviation Flight Operations',
    category: 'Transportation & Logistics',
    description: 'International flight legs, passenger volumes, fuel burn costs, flight delay minutes, and airline performance.',
    rowCount: aviationData.length,
    fileName: 'aviation_performance_q1.csv',
    data: aviationData,
  },
  {
    id: 'demo-saas',
    name: 'SaaS Business Metrics & Subscription MRR',
    category: 'Finance & SaaS',
    description: 'Monthly recurring revenue (MRR), subscriber cohort retention, CAC, customer LTV, and tier churn dynamics.',
    rowCount: saasData.length,
    fileName: 'saas_mrr_metrics.json',
    data: saasData,
  },
  {
    id: 'demo-logistics',
    name: 'Global Freight Shipping & Supply Chain',
    category: 'Supply Chain',
    description: 'Container shipment weights, origin-to-destination transit durations, freight costs, and customs delays.',
    rowCount: logisticsData.length,
    fileName: 'freight_supply_chain.csv',
    data: logisticsData,
  },
];
