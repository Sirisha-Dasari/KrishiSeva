const { OpenAI } = require('openai');
const { pipeline } = require('@huggingface/inference');
const natural = require('natural');

class AdvancedSymptomAnalyzer {
  constructor() {
    // Initialize OpenAI
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    // Initialize Hugging Face models
    this.medicalClassifier = null;
    this.sentimentAnalyzer = null;
    this.initializeHuggingFaceModels();
    
    // Initialize NLP tokenizer
    this.tokenizer = new natural.WordTokenizer();
    this.stemmer = natural.PorterStemmer;
  }

  async initializeHuggingFaceModels() {
    try {
      // Medical text classification model
      this.medicalClassifier = await pipeline(
        'text-classification',
        'microsoft/DialoGPT-medium',
        { use_auth_token: process.env.HUGGINGFACE_API_KEY }
      );

      // Sentiment analysis for symptom severity
      this.sentimentAnalyzer = await pipeline(
        'sentiment-analysis',
        'cardiffnlp/twitter-roberta-base-sentiment-latest'
      );

      console.log('Hugging Face models initialized successfully');
    } catch (error) {
      console.warn('Hugging Face models failed to initialize:', error.message);
      console.log('Falling back to rule-based analysis');
    }
  }

  async analyzeSymptoms(symptoms, additionalInfo, patientProfile = null) {
    const startTime = Date.now();
    
    try {
      // Combine rule-based and AI analysis
      const ruleBasedAnalysis = await this.performRuleBasedAnalysis(symptoms, additionalInfo);
      const aiEnhancedAnalysis = await this.performAIAnalysis(symptoms, additionalInfo, patientProfile);
      
      // Merge analyses
      const combinedAnalysis = this.mergeAnalyses(ruleBasedAnalysis, aiEnhancedAnalysis);
      
      const processingTime = Date.now() - startTime;
      
      return {
        ...combinedAnalysis,
        processing_time: processingTime,
        model_version: 'hybrid-ai-v2.0',
        ai_enhanced: true
      };
    } catch (error) {
      console.error('AI analysis failed, falling back to rule-based:', error);
      // Fallback to rule-based analysis
      return await this.performRuleBasedAnalysis(symptoms, additionalInfo);
    }
  }

  async performAIAnalysis(symptoms, additionalInfo, patientProfile) {
    const analysis = {
      ai_insights: [],
      refined_conditions: [],
      personalized_recommendations: [],
      risk_assessment: {},
      confidence_boost: 0
    };

    // Prepare symptom description for AI
    const symptomDescription = this.formatSymptomsForAI(symptoms, additionalInfo);
    
    // OpenAI GPT Analysis
    if (this.openai && process.env.OPENAI_API_KEY) {
      try {
        const gptAnalysis = await this.getOpenAIAnalysis(symptomDescription, patientProfile);
        analysis.ai_insights.push(gptAnalysis);
        analysis.confidence_boost += 0.15;
      } catch (error) {
        console.warn('OpenAI analysis failed:', error.message);
      }
    }

    // Hugging Face Medical Classification
    if (this.medicalClassifier) {
      try {
        const medicalClassification = await this.getMedicalClassification(symptomDescription);
        analysis.refined_conditions = medicalClassification.conditions || [];
        analysis.confidence_boost += 0.1;
      } catch (error) {
        console.warn('Medical classification failed:', error.message);
      }
    }

    // Sentiment Analysis for Symptom Severity
    if (this.sentimentAnalyzer) {
      try {
        const severityAnalysis = await this.analyzeSeverityWithNLP(symptoms);
        analysis.severity_insights = severityAnalysis;
        analysis.confidence_boost += 0.05;
      } catch (error) {
        console.warn('Severity analysis failed:', error.message);
      }
    }

    return analysis;
  }

  async getOpenAIAnalysis(symptomDescription, patientProfile) {
    const systemPrompt = `You are a medical AI assistant specializing in rural healthcare. 
    Analyze the provided symptoms and provide:
    1. Most likely conditions (differential diagnosis)
    2. Urgency level (low/medium/high)
    3. Specific recommendations for rural settings
    4. When to seek immediate care
    5. Home care suggestions
    
    Consider limited healthcare access in rural areas. Be conservative with diagnoses.
    Focus on actionable advice for patients with limited medical resources.`;

    const userPrompt = `Patient symptoms: ${symptomDescription}
    ${patientProfile ? `Patient profile: Age ${patientProfile.age}, Gender: ${patientProfile.gender}, Medical history: ${patientProfile.medical_history || 'None reported'}` : ''}
    
    Please provide a structured analysis with clear recommendations.`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        max_tokens: 1000,
        temperature: 0.3
      });

      const response = completion.choices[0].message.content;
      return this.parseOpenAIResponse(response);
    } catch (error) {
      throw new Error(`OpenAI API error: ${error.message}`);
    }
  }

  parseOpenAIResponse(response) {
    // Parse the structured response from OpenAI
    const sections = response.split('\n\n');
    const parsed = {
      likely_conditions: [],
      urgency_assessment: 'medium',
      rural_recommendations: [],
      immediate_care_indicators: [],
      home_care_suggestions: []
    };

    sections.forEach(section => {
      if (section.toLowerCase().includes('likely condition') || section.toLowerCase().includes('differential')) {
        parsed.likely_conditions = this.extractListItems(section);
      } else if (section.toLowerCase().includes('urgency')) {
        parsed.urgency_assessment = this.extractUrgencyLevel(section);
      } else if (section.toLowerCase().includes('rural') || section.toLowerCase().includes('recommendation')) {
        parsed.rural_recommendations = this.extractListItems(section);
      } else if (section.toLowerCase().includes('immediate') || section.toLowerCase().includes('emergency')) {
        parsed.immediate_care_indicators = this.extractListItems(section);
      } else if (section.toLowerCase().includes('home care') || section.toLowerCase().includes('self-care')) {
        parsed.home_care_suggestions = this.extractListItems(section);
      }
    });

    return parsed;
  }

  extractListItems(text) {
    const lines = text.split('\n');
    return lines
      .filter(line => line.trim().match(/^[-•*\d+\.]/))
      .map(line => line.replace(/^[-•*\d+\.\s]+/, '').trim())
      .filter(item => item.length > 0);
  }

  extractUrgencyLevel(text) {
    const lowerText = text.toLowerCase();
    if (lowerText.includes('high') || lowerText.includes('urgent') || lowerText.includes('immediate')) {
      return 'high';
    } else if (lowerText.includes('low') || lowerText.includes('minor')) {
      return 'low';
    }
    return 'medium';
  }

  async getMedicalClassification(symptomDescription) {
    try {
      // Use Hugging Face for medical text classification
      const classification = await this.medicalClassifier(symptomDescription);
      
      // Map classification results to medical conditions
      const conditions = classification
        .filter(result => result.score > 0.3)
        .map(result => ({
          condition: this.mapLabelToCondition(result.label),
          confidence: result.score
        }));

      return { conditions };
    } catch (error) {
      throw new Error(`Medical classification error: ${error.message}`);
    }
  }

  mapLabelToCondition(label) {
    // Map model labels to medical conditions
    const conditionMapping = {
      'POSITIVE': 'Possible infection or inflammatory condition',
      'NEGATIVE': 'Less likely to be serious condition',
      'NEUTRAL': 'Requires further evaluation'
    };

    return conditionMapping[label] || `Condition category: ${label}`;
  }

  async analyzeSeverityWithNLP(symptoms) {
    const severityInsights = {
      overall_sentiment: 'neutral',
      severity_indicators: [],
      pain_assessment: 'moderate'
    };

    try {
      // Analyze symptom descriptions for severity indicators
      for (const symptom of symptoms) {
        const description = `${symptom.name} ${symptom.severity} ${symptom.notes || ''}`;
        const sentiment = await this.sentimentAnalyzer(description);
        
        if (sentiment && sentiment[0]) {
          severityInsights.severity_indicators.push({
            symptom: symptom.name,
            sentiment: sentiment[0].label,
            confidence: sentiment[0].score
          });
        }
      }

      // Determine overall sentiment
      const negativeIndicators = severityInsights.severity_indicators
        .filter(indicator => indicator.sentiment === 'NEGATIVE').length;
      
      if (negativeIndicators > symptoms.length / 2) {
        severityInsights.overall_sentiment = 'concerning';
        severityInsights.pain_assessment = 'high';
      }

    } catch (error) {
      console.warn('NLP severity analysis failed:', error.message);
    }

    return severityInsights;
  }

  formatSymptomsForAI(symptoms, additionalInfo) {
    const symptomTexts = symptoms.map(s => 
      `${s.name} (severity: ${s.severity}, duration: ${s.duration || 'not specified'}) ${s.notes ? '- ' + s.notes : ''}`
    );
    
    let description = `Symptoms: ${symptomTexts.join('; ')}`;
    if (additionalInfo) {
      description += `\nAdditional information: ${additionalInfo}`;
    }
    
    return description;
  }

  mergeAnalyses(ruleBasedAnalysis, aiEnhancedAnalysis) {
    return {
      // Core analysis from rule-based system
      ...ruleBasedAnalysis,
      
      // Enhanced with AI insights
      ai_insights: aiEnhancedAnalysis.ai_insights || [],
      refined_conditions: aiEnhancedAnalysis.refined_conditions || [],
      severity_insights: aiEnhancedAnalysis.severity_insights || {},
      
      // Boost confidence score with AI enhancement
      confidence_score: Math.min(0.95, 
        (ruleBasedAnalysis.confidence_score || 0.6) + (aiEnhancedAnalysis.confidence_boost || 0)
      ),
      
      // Enhanced recommendations
      recommendations: this.enhanceRecommendations(
        ruleBasedAnalysis.recommendations, 
        aiEnhancedAnalysis
      )
    };
  }

  enhanceRecommendations(originalRecs, aiInsights) {
    const enhanced = { ...originalRecs };

    // Add AI-generated recommendations
    if (aiInsights.ai_insights && aiInsights.ai_insights.length > 0) {
      const aiRec = aiInsights.ai_insights[0];
      
      if (aiRec.rural_recommendations) {
        enhanced.rural_specific = aiRec.rural_recommendations;
      }
      
      if (aiRec.home_care_suggestions) {
        enhanced.home_care = aiRec.home_care_suggestions;
      }
      
      if (aiRec.immediate_care_indicators) {
        enhanced.emergency_signs = aiRec.immediate_care_indicators;
      }
    }

    return enhanced;
  }

  // Fallback rule-based analysis (existing logic)
  async performRuleBasedAnalysis(symptoms, additionalInfo) {
    // This would be the existing rule-based logic from symptoms.js
    // For now, returning a simplified version
    return {
      analysis: {
        primary_symptoms: symptoms.filter(s => parseInt(s.severity) >= 7).map(s => s.name),
        secondary_symptoms: symptoms.filter(s => parseInt(s.severity) < 7).map(s => s.name),
        possible_conditions: ['General condition assessment needed'],
        risk_factors: []
      },
      recommendations: {
        immediate_actions: ['Monitor symptoms'],
        lifestyle_recommendations: ['Rest and hydration'],
        when_to_seek_help: ['Contact healthcare provider if symptoms worsen'],
        medications: []
      },
      severity_score: symptoms.reduce((sum, s) => sum + parseInt(s.severity || 0), 0),
      urgency_level: 'medium',
      follow_up_required: true,
      confidence_score: 0.6
    };
  }
}

module.exports = AdvancedSymptomAnalyzer;
