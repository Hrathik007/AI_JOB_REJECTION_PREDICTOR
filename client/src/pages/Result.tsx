import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/client';
import TrafficLight from '../components/TrafficLight';

export default function Result() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPrediction = async () => {
      try {
        const response = await api.get(`/predict/${id}`);
        setData(response.data.data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load prediction');
      } finally {
        setLoading(false);
      }
    };

    fetchPrediction();
  }, [id]);

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-50 p-4 rounded-md">
        <p className="text-red-800">{error}</p>
      </div>
    );
  }

  const { rejectionProbability, riskLevel, attribution, suggestions, confidence } = data;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Prediction Results</h1>

      <TrafficLight riskLevel={riskLevel} probability={rejectionProbability} />

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Key Factors</h2>
        <div className="space-y-3">
          {attribution.map((attr: any, idx: number) => (
            <div key={idx} className="flex items-start">
              <span
                className={`inline-block w-20 text-right mr-4 font-medium ${
                  attr.weight > 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {attr.weight > 0 ? '+' : ''}
                {Math.round(attr.weight * 100)}%
              </span>
              <div>
                <p className="font-medium text-gray-900 capitalize">
                  {attr.feature.replace(/_/g, ' ')}
                </p>
                <p className="text-sm text-gray-600">{attr.explanation}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Suggestions for Improvement</h2>
        <ul className="space-y-2">
          {suggestions.map((suggestion: string, idx: number) => (
            <li key={idx} className="flex items-start">
              <span className="text-primary-600 mr-2">•</span>
              <span className="text-gray-700">{suggestion}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-sm text-gray-600">
          <strong>Confidence:</strong> {Math.round(confidence * 100)}%
        </p>
        <p className="text-xs text-gray-500 mt-2">
          This prediction is based on resume-job matching and should be used as guidance only.
        </p>
      </div>
    </div>
  );
}
