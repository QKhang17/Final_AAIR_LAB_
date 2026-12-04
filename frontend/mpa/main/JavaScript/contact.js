(() => {
    const form = document.getElementById('contactForm');
    const formContainer = document.getElementById('contactFormContainer');
    const successSlate = document.getElementById('contactSuccessSlate');
    const status = document.getElementById('contactFormStatus');
    const submitButton = document.getElementById('submitContactBtn');
    const buttonText = document.getElementById('btnText');
    const resetButton = document.getElementById('resetContactBtn');

    if (!form || !formContainer || !successSlate || !status || !submitButton || !buttonText) return;

    const fields = [...form.querySelectorAll('input, select, textarea')];

    const setStatus = (message, type = 'error') => {
        status.textContent = message;
        status.className = `contact-form-status${type === 'success' ? ' is-success' : ''}`;
        status.hidden = false;
    };

    const clearStatus = () => {
        status.textContent = '';
        status.className = 'contact-form-status';
        status.hidden = true;
    };

    const clearFieldError = field => {
        field.closest('.contact-field')?.classList.remove('is-invalid');
        if (fields.every(item => item.checkValidity())) clearStatus();
    };

    const validateForm = () => {
        const invalidFields = fields.filter(field => !field.checkValidity());
        fields.forEach(field => {
            field.closest('.contact-field')?.classList.toggle('is-invalid', invalidFields.includes(field));
        });

        if (!invalidFields.length) return true;

        setStatus('Please complete the highlighted fields before sending your message.');
        invalidFields[0].focus();
        return false;
    };

    const setSubject = (subjectText, inquiryType = '') => {
        const subjectInput = document.getElementById('subject');
        const inquirySelect = document.getElementById('inquiryType');
        if (subjectInput) {
            subjectInput.value = subjectText;
            clearFieldError(subjectInput);
        }
        if (inquirySelect && inquiryType) {
            inquirySelect.value = inquiryType;
            clearFieldError(inquirySelect);
        }
        document.getElementById('messageBody')?.focus();
    };

    const handleContactSubmit = event => {
        event.preventDefault();
        clearStatus();
        if (!validateForm()) return;

        setStatus('Online inquiries are currently unavailable. Your message has not been sent.');
    };

    const resetContactForm = () => {
        form.reset();
        fields.forEach(field => field.closest('.contact-field')?.classList.remove('is-invalid'));
        clearStatus();
        formContainer.hidden = false;
        successSlate.hidden = true;
        submitButton.disabled = false;
        buttonText.textContent = 'Send message';
        document.getElementById('fullName')?.focus();
    };

    fields.forEach(field => {
        field.addEventListener('input', () => clearFieldError(field));
        field.addEventListener('change', () => clearFieldError(field));
    });

    form.addEventListener('submit', handleContactSubmit);
    resetButton?.addEventListener('click', resetContactForm);

    document.querySelectorAll('[data-contact-subject]').forEach(link => {
        link.addEventListener('click', event => {
            event.preventDefault();
            setSubject(link.dataset.contactSubject, link.dataset.contactInquiry || '');
            form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    window.setSubject = setSubject;
    window.handleContactSubmit = handleContactSubmit;
    window.resetContactForm = resetContactForm;
})();
