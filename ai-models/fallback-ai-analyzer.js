// Simple AI-Enhanced Analyzer with graceful fallback
class SimpleAIAnalyzer {
  constructor() {
    this.hf = null;
    this.initializeHuggingFace();
  }

  async initializeHuggingFace() {
    try {
      if (process.env.HUGGINGFACE_API_KEY && process.env.HUGGINGFACE_API_KEY !== 'hf_your_huggingface_token_here') {
        const { HfInference } = require('@huggingface/inference');
        this.hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
        console.log('🤗 Hugging Face AI initialized successfully');
      } else {
        console.log('ℹ️  Running without Hugging Face API (using rule-based analysis)');
      }
    } catch (error) {
      console.warn('⚠️ Hugging Face initialization failed, using rule-based analysis:', error.message);
    }
  }

  async analyzeSymptoms(symptoms, additionalInfo = '', language = 'English') {
    console.log('🔍 Starting AI symptom analysis...');
    
    // Start with rule-based analysis
    const ruleBasedAnalysis = this.performRuleBasedAnalysis(symptoms, language);
    
    // Try to enhance with AI if available
    if (this.hf) {
      try {
        const aiEnhancement = await this.performAIEnhancement(symptoms, additionalInfo);
        return this.combineAnalysis(ruleBasedAnalysis, aiEnhancement, language);
      } catch (error) {
        console.warn('⚠️ AI enhancement failed, using rule-based:', error.message);
      }
    }
    
    return ruleBasedAnalysis;
  }

  async performAIEnhancement(symptoms, additionalInfo) {
    if (!this.hf) return null;

    const symptomText = symptoms.map(s => 
      `${s.name} ${s.severity ? `(severity: ${s.severity})` : ''} ${s.duration ? `(duration: ${s.duration})` : ''}`
    ).join(', ');

    try {
      // Simple sentiment analysis for severity assessment
      const result = await this.hf.textClassification({
        model: 'cardiffnlp/twitter-roberta-base-sentiment-latest',
        inputs: `Medical symptoms: ${symptomText}. ${additionalInfo}`
      });

      return {
        sentiment: result,
        confidence: result[0]?.score || 0.5,
        aiProcessed: true
      };
    } catch (error) {
      console.warn('AI processing error:', error.message);
      return null;
    }
  }

  performRuleBasedAnalysis(symptoms, language = 'English') {
    const symptomNames = symptoms.map(s => s.name.toLowerCase()).join(' ');
    
    // Emergency symptoms (Red - Immediate attention)
    const emergencyKeywords = [
      'chest pain', 'difficulty breathing', 'severe bleeding', 'unconscious', 
      'stroke', 'heart attack', 'severe abdominal pain', 'suicide', 'overdose'
    ];
    const emergencyMatch = emergencyKeywords.some(keyword => symptomNames.includes(keyword));
    
    // Urgent symptoms (Yellow - See doctor)
    const urgentKeywords = [
      'high fever', 'persistent vomiting', 'severe headache', 'dehydration', 
      'infection', 'severe pain', 'blood in urine', 'difficulty swallowing'
    ];
    const urgentMatch = urgentKeywords.some(keyword => symptomNames.includes(keyword));
    
    // Moderate symptoms
    const moderateKeywords = [
      'fever', 'headache', 'nausea', 'fatigue', 'cough', 'sore throat', 'body ache'
    ];
    const moderateMatch = moderateKeywords.some(keyword => symptomNames.includes(keyword));
    
    if (emergencyMatch) {
      return {
        urgencyLevel: 'HIGH',
        diagnosis: 'Emergency condition detected - Immediate medical attention required',
        recommendations: [
          'Call emergency services immediately (108)',
          'Go to nearest hospital emergency room',
          'Do not drive yourself - call an ambulance',
          'Stay calm and follow emergency operator instructions'
        ],
        confidence: 0.95,
        color: 'red',
        severity: 9,
        aiEnhanced: false,
        localizedMessage: this.getLocalizedMessage('HIGH', language)
      };
    }
    
    if (urgentMatch) {
      return {
        urgencyLevel: 'MEDIUM',
        diagnosis: 'Condition requires prompt medical consultation',
        recommendations: [
          'Consult a doctor within 24 hours',
          'Monitor symptoms closely for any worsening',
          'Stay hydrated and get adequate rest',
          'Seek immediate care if symptoms worsen',
          'Consider teleconsultation for rural areas'
        ],
        confidence: 0.85,
        color: 'yellow',
        severity: 6,
        aiEnhanced: false,
        localizedMessage: this.getLocalizedMessage('MEDIUM', language)
      };
    }
    
    if (moderateMatch) {
      return {
        urgencyLevel: 'LOW-MEDIUM',
        diagnosis: 'Monitor symptoms and consider medical consultation if persistent',
        recommendations: [
          'Monitor symptoms for 24-48 hours',
          'Rest and maintain good hydration',
          'Use appropriate home remedies',
          'Consult doctor if symptoms persist or worsen',
          'Maintain healthy diet and sleep'
        ],
        confidence: 0.75,
        color: 'orange',
        severity: 4,
        aiEnhanced: false,
        localizedMessage: this.getLocalizedMessage('LOW-MEDIUM', language)
      };
    }
    
    // Mild symptoms (Green - Home care)
    return {
      urgencyLevel: 'LOW',
      diagnosis: 'Mild symptoms - Home care and monitoring recommended',
      recommendations: [
        'Rest and stay well hydrated',
        'Monitor symptoms for 2-3 days',
        'Use appropriate home remedies',
        'Maintain nutritious diet',
        'Consult doctor only if symptoms persist beyond 3 days'
      ],
      confidence: 0.7,
      color: 'green',
      severity: 2,
      aiEnhanced: false,
      localizedMessage: this.getLocalizedMessage('LOW', language)
    };
  }

  combineAnalysis(ruleBasedAnalysis, aiEnhancement, language) {
    if (!aiEnhancement) {
      return ruleBasedAnalysis;
    }

    // Enhanced analysis with AI insights
    const enhanced = { ...ruleBasedAnalysis };
    enhanced.aiEnhanced = true;
    enhanced.confidence = Math.min(enhanced.confidence + 0.1, 0.98);

    // Adjust based on AI sentiment if very negative
    if (aiEnhancement.sentiment?.[0]?.label === 'NEGATIVE' && aiEnhancement.sentiment[0].score > 0.8) {
      if (enhanced.urgencyLevel === 'LOW') {
        enhanced.urgencyLevel = 'LOW-MEDIUM';
        enhanced.diagnosis = 'AI suggests closer monitoring - ' + enhanced.diagnosis;
        enhanced.color = 'orange';
      }
    }

    // Add AI insights
    enhanced.aiInsights = {
      sentimentAnalysis: aiEnhancement.sentiment?.[0]?.label || 'neutral',
      confidenceScore: aiEnhancement.confidence,
      processed: aiEnhancement.aiProcessed
    };

    return enhanced;
  }

  getLocalizedMessage(urgencyLevel, language) {
    const messages = {
      'HIGH': {
        'English': 'Emergency - Seek immediate medical attention',
        'Telugu': 'అత్యవసరం - తక్షణ వైద్య సహాయం అవసరం',
        'Hindi': 'आपातकाल - तत्काल चिकित्सा सहायता लें'
      },
      'MEDIUM': {
        'English': 'Urgent - Doctor consultation recommended within 24 hours',
        'Telugu': 'అత్యవసరం - 24 గంటలలో వైద్యుని సలహా అవసరం',
        'Hindi': 'तत्काल - 24 घंटों में डॉक्टर की सलाह लें'
      },
      'LOW-MEDIUM': {
        'English': 'Monitor closely - Medical consultation if symptoms persist',
        'Telugu': 'జాగ్రత్తగా పరిశీలించండి - లక్షణాలు కొనసాగితే వైద్య సలహా',
        'Hindi': 'बारीकी से निगरानी करें - लक्षण बने रहने पर डॉक्टर से सलाह लें'
      },
      'LOW': {
        'English': 'Home care recommended - Monitor and rest',
        'Telugu': 'ఇంటి వైద్యం సిఫార్సు - పరిశీలించి విశ్రాంతి తీసుకోండి',
        'Hindi': 'घरेलू देखभाल की सिफारिश - निगरानी करें और आराम करें'
      }
    };
    
    return messages[urgencyLevel]?.[language] || messages[urgencyLevel]?.['English'] || 'Medical evaluation recommended';
  }
}

module.exports = SimpleAIAnalyzer;
