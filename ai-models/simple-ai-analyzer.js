const { HfInference } = require('@huggingface/inference');

class SimpleAIAnalyzer {
  constructor() {
    // Initialize Hugging Face with your token
    this.hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
    console.log('🤗 Hugging Face AI Analyzer initialized');
  }

  async analyzeSymptoms(symptoms, additionalInfo = '', language = 'English') {
    console.log('🔍 Starting AI symptom analysis...');
    
    try {
      // Format symptoms for AI analysis
      const symptomText = this.formatSymptomsForAI(symptoms, additionalInfo);
      
      // Perform AI analysis
      const aiAnalysis = await this.performHuggingFaceAnalysis(symptomText);
      
      // Combine with rule-based analysis for better results
      const ruleBasedAnalysis = this.performRuleBasedAnalysis(symptoms);
      
      // Merge AI and rule-based results
      const finalAnalysis = this.combineAnalysis(aiAnalysis, ruleBasedAnalysis, language);
      
      console.log('✅ AI analysis completed successfully');
      return finalAnalysis;
      
    } catch (error) {
      console.warn('⚠️ AI analysis failed, falling back to rule-based:', error.message);
      // Fallback to rule-based analysis
      return this.performRuleBasedAnalysis(symptoms, language);
    }
  }

  formatSymptomsForAI(symptoms, additionalInfo) {
    let text = 'Patient symptoms: ';
    
    symptoms.forEach(symptom => {
      text += `${symptom.name}`;
      if (symptom.severity) text += ` (severity: ${symptom.severity})`;
      if (symptom.duration) text += ` (duration: ${symptom.duration})`;
      if (symptom.notes) text += ` (notes: ${symptom.notes})`;
      text += ', ';
    });
    
    if (additionalInfo) {
      text += `Additional information: ${additionalInfo}`;
    }
    
    return text;
  }

  async performHuggingFaceAnalysis(symptomText) {
    try {
      // Use sentiment analysis to assess severity
      const sentimentResult = await this.hf.textClassification({
        model: 'cardiffnlp/twitter-roberta-base-sentiment-latest',
        inputs: symptomText
      });

      // Use question-answering for medical insights
      const medicalQA = await this.hf.questionAnswering({
        model: 'deepset/roberta-base-squad2',
        inputs: {
          question: 'What is the urgency level and recommended action for these symptoms?',
          context: `Medical symptoms analysis: ${symptomText}. Consider urgency levels: low (home care), medium (doctor consultation), high (emergency care).`
        }
      });

      return {
        sentiment: sentimentResult,
        medicalAdvice: medicalQA,
        aiConfidence: this.calculateConfidence(sentimentResult, medicalQA)
      };

    } catch (error) {
      console.warn('Hugging Face API error:', error.message);
      throw error;
    }
  }

  calculateConfidence(sentiment, medicalQA) {
    let confidence = 0.5; // Base confidence
    
    if (sentiment && sentiment[0]?.score) {
      confidence += sentiment[0].score * 0.3;
    }
    
    if (medicalQA && medicalQA.score) {
      confidence += medicalQA.score * 0.2;
    }
    
    return Math.min(confidence, 0.95); // Cap at 95%
  }

  performRuleBasedAnalysis(symptoms, language = 'English') {
    const symptomNames = symptoms.map(s => s.name.toLowerCase()).join(' ');
    
    // Emergency symptoms (Red - Immediate attention)
    const emergencyKeywords = ['chest pain', 'difficulty breathing', 'severe bleeding', 'unconscious', 'stroke', 'heart attack'];
    const emergencyMatch = emergencyKeywords.some(keyword => symptomNames.includes(keyword));
    
    // Urgent symptoms (Yellow - See doctor)
    const urgentKeywords = ['high fever', 'persistent vomiting', 'severe headache', 'dehydration', 'infection'];
    const urgentMatch = urgentKeywords.some(keyword => symptomNames.includes(keyword));
    
    if (emergencyMatch) {
      return {
        urgencyLevel: 'HIGH',
        diagnosis: 'Emergency condition detected',
        recommendations: [
          'Seek immediate medical attention',
          'Call emergency services: 108',
          'Go to nearest hospital immediately',
          'Do not delay treatment'
        ],
        aiEnhanced: false,
        confidence: 0.9,
        color: 'red'
      };
    }
    
    if (urgentMatch) {
      return {
        urgencyLevel: 'MEDIUM',
        diagnosis: 'Condition requires medical consultation',
        recommendations: [
          'Consult a doctor within 24 hours',
          'Monitor symptoms closely',
          'Stay hydrated and rest',
          'Contact teleconsultation if symptoms worsen'
        ],
        aiEnhanced: false,
        confidence: 0.8,
        color: 'yellow'
      };
    }
    
    return {
      urgencyLevel: 'LOW',
      diagnosis: 'Mild symptoms - Home care recommended',
      recommendations: [
        'Rest and stay hydrated',
        'Monitor symptoms for 2-3 days',
        'Use home remedies as appropriate',
        'Consult doctor if symptoms persist'
      ],
      aiEnhanced: false,
      confidence: 0.7,
      color: 'green'
    };
  }

  combineAnalysis(aiAnalysis, ruleBasedAnalysis, language) {
    // Start with rule-based analysis as foundation
    let finalAnalysis = { ...ruleBasedAnalysis };
    
    // Enhance with AI insights if available
    if (aiAnalysis && aiAnalysis.sentiment) {
      finalAnalysis.aiEnhanced = true;
      finalAnalysis.confidence = Math.max(finalAnalysis.confidence, aiAnalysis.aiConfidence);
      
      // Adjust urgency based on AI sentiment
      const sentiment = aiAnalysis.sentiment[0];
      if (sentiment?.label === 'NEGATIVE' && sentiment.score > 0.8) {
        // Negative sentiment might indicate more serious condition
        if (finalAnalysis.urgencyLevel === 'LOW') {
          finalAnalysis.urgencyLevel = 'MEDIUM';
          finalAnalysis.diagnosis = 'AI suggests closer monitoring required';
        }
      }
      
      // Add AI-generated insights
      if (aiAnalysis.medicalAdvice?.answer) {
        finalAnalysis.aiInsights = aiAnalysis.medicalAdvice.answer;
      }
    }
    
    // Add language support
    finalAnalysis.language = language;
    finalAnalysis.localizedMessage = this.getLocalizedMessage(finalAnalysis.urgencyLevel, language);
    
    return finalAnalysis;
  }

  getLocalizedMessage(urgencyLevel, language) {
    const messages = {
      'HIGH': {
        'English': 'Immediate medical attention required',
        'Telugu': 'తక్షణ వైద్య సహాయం అవసరం',
        'Hindi': 'तत्काल चिकित्सा सहायता की आवश्यकता'
      },
      'MEDIUM': {
        'English': 'Doctor consultation recommended',
        'Telugu': 'వైద్యుని సలహా అవసరం',
        'Hindi': 'डॉक्टर की सलाह की आवश्यकता'
      },
      'LOW': {
        'English': 'Home care and monitoring recommended',
        'Telugu': 'ఇంటి వైద్యం మరియు పరిశీలన సిఫార్సు చేయబడింది',
        'Hindi': 'घरेलू देखभाल और निगरानी की सिफारिश'
      }
    };
    
    return messages[urgencyLevel]?.[language] || messages[urgencyLevel]?.['English'] || 'Medical evaluation recommended';
  }
}

module.exports = SimpleAIAnalyzer;
