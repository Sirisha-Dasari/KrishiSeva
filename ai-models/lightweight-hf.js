// Super lightweight Hugging Face integration
class HuggingFaceAI {
  constructor() {
    this.apiKey = process.env.HUGGINGFACE_API_KEY;
    this.isActive = this.apiKey && this.apiKey !== 'hf_your_huggingface_token_here';
    
    if (this.isActive) {
      console.log('🤗 Hugging Face AI activated with FREE tier');
    } else {
      console.log('ℹ️  Using rule-based analysis (Hugging Face not configured)');
    }
  }

  async analyzeWithAPI(text) {
    if (!this.isActive) return null;

    try {
      const fetch = require('node-fetch');
      
      const response = await fetch(
        'https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: text }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.warn('Hugging Face API call failed:', error.message);
      return null;
    }
  }
}

module.exports = HuggingFaceAI;
