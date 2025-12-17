interface TrafficLightProps {
  riskLevel: 'green' | 'yellow' | 'red';
  probability: number;
}

export default function TrafficLight({ riskLevel, probability }: TrafficLightProps) {
  const colors = {
    green: {
      bg: 'bg-success-50',
      border: 'border-success-500',
      text: 'text-success-700',
      light: 'bg-success-500',
    },
    yellow: {
      bg: 'bg-warning-50',
      border: 'border-warning-500',
      text: 'text-warning-700',
      light: 'bg-warning-500',
    },
    red: {
      bg: 'bg-danger-50',
      border: 'border-danger-500',
      text: 'text-danger-700',
      light: 'bg-danger-500',
    },
  };

  const { bg, border, text, light } = colors[riskLevel];

  return (
    <div className={`${bg} border-2 ${border} rounded-lg p-6`}>
      <div className="flex items-center justify-between">
        <div>
          <h3 className={`text-2xl font-bold ${text}`}>
            {probability}% Rejection Risk
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            {riskLevel === 'green' && 'Strong match! Good chances.'}
            {riskLevel === 'yellow' && 'Moderate risk. Room for improvement.'}
            {riskLevel === 'red' && 'High risk. Consider improvements.'}
          </p>
        </div>
        <div className="flex flex-col space-y-2">
          <div
            className={`w-12 h-12 rounded-full ${
              riskLevel === 'red' ? light : 'bg-gray-300'
            }`}
          />
          <div
            className={`w-12 h-12 rounded-full ${
              riskLevel === 'yellow' ? light : 'bg-gray-300'
            }`}
          />
          <div
            className={`w-12 h-12 rounded-full ${
              riskLevel === 'green' ? light : 'bg-gray-300'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
