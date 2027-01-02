package co.misfinanzas.app;

import android.content.Context;

import java.util.HashMap;
import java.util.Map;

/** Textos del widget y de sus ventanas en el idioma que eligió la app (es, en o pt). Las cifras siguen al país. */
final class Idioma {
    private static String lg = "es";
    private static final Map<String, String[]> T = new HashMap<>();

    private static final String[][] MESES = {
            {"enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"},
            {"january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"},
            {"janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"}};
    private static final String[][] MN = {
            {"ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"},
            {"jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"},
            {"jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"}};
    private static final String[][] LETRAS = {
            {"D", "L", "M", "M", "J", "V", "S"},
            {"S", "M", "T", "W", "T", "F", "S"},
            {"D", "S", "T", "Q", "Q", "S", "S"}};

    private Idioma() {}

    private static void p(String es, String en, String pt) {
        T.put(es, new String[] {en, pt});
    }

    static {
        // Widget
        p("◆  Qullqi", "◆  Qullqi", "◆  Qullqi");
        p("Qullqi", "Qullqi", "Qullqi");
        p("Este día", "This day", "Este dia");
        p("Balance", "Balance", "Saldo");
        p("Balance del mes", "Month's balance", "Saldo do mês");
        p("Balance general", "Overall balance", "Saldo geral");
        p("Esta semana te quedan", "Left to spend this week", "Nesta semana restam");
        p("Esta semana te pasaste por", "Over this week by", "Nesta semana passou em");
        p("Semana: te quedan", "Week: left", "Semana: restam");
        p("Semana: te pasaste", "Week: over", "Semana: passou");
        p("Del mes quedan", "Left this month", "Do mês restam");
        p("Meta", "Goal", "Meta");
        p("Total registrado", "Total recorded", "Total registrado");
        p("Deuda", "Debt", "Dívida");
        p("Inversiones", "Investments", "Investimentos");
        p("Actualizado", "Updated", "Atualizado");
        p("+ Ingreso", "+ Income", "+ Receita");
        p("− Egreso", "− Expense", "− Despesa");
        p("Inversión", "Investment", "Investimento");
        p("Dictar por voz", "Dictate by voice", "Ditar por voz");
        p("Ver el día", "Show day", "Ver o dia");
        p("Abre Qullqi una vez para enlazar el widget.", "Open Qullqi once to link the widget.",
                "Abra o Qullqi uma vez para vincular o widget.");
        p("Cifras ocultas. Lo que anotes se guarda al abrir la app.", "Figures hidden. What you jot down is saved when you open the app.",
                "Valores ocultos. O que você anotar é salvo ao abrir o app.");
        p("Incluye 1 anotación del widget", "Includes 1 entry from the widget", "Inclui 1 anotação do widget");
        p("Incluye %d anotaciones del widget", "Includes %d entries from the widget", "Inclui %d anotações do widget");
        p("1 anotación se guarda al abrir la app", "1 entry is saved when you open the app", "1 anotação é salva ao abrir o app");
        p("%d anotaciones se guardan al abrir la app", "%d entries are saved when you open the app", "%d anotações são salvas ao abrir o app");
        p("Sin movimientos este día.", "No entries this day.", "Sem lançamentos neste dia.");
        p("Sin categoría", "No category", "Sem categoria");
        p("y %d más", "and %d more", "e mais %d");
        p("Dólar", "Dollar", "Dólar");
        p("Oro", "Gold", "Ouro");
        p("(tu tasa)", "(your rate)", "(sua taxa)");
        p("Sin dólar ni oro guardados para este día", "No dollar or gold price saved for this day",
                "Sem dólar nem ouro salvos para este dia");
        // Categorías (solo se traduce lo que se ve; se guarda el nombre en español, como en la app)
        p("Fondo de pensiones voluntarias", "Voluntary pension fund", "Previdência privada");
        p("Bonos y TES", "Bonds", "Títulos e bonds");
        p("Cuenta de ahorro", "Savings account", "Conta poupança");
        p("Oro y metales", "Gold and metals", "Ouro e metais");
        p("Finca raíz", "Real estate", "Imóveis");
        p("Negocio", "Business", "Negócio");
        p("Préstamo a terceros", "Loan to others", "Empréstimo a terceiros");
        p("Divisas", "Foreign currency", "Moedas estrangeiras");
        p("Crowdfunding", "Crowdfunding", "Crowdfunding");
        p("Arriendo", "Rent", "Aluguel");
        p("Supermercado", "Groceries", "Supermercado");
        p("Restaurantes", "Restaurants", "Restaurantes");
        p("Combustible", "Fuel", "Combustível");
        p("Vehículo", "Vehicle", "Veículo");
        p("Seguros", "Insurance", "Seguros");
        p("Internet y telefonía", "Internet and phone", "Internet e telefone");
        p("Suscripciones", "Subscriptions", "Assinaturas");
        p("Hogar", "Home", "Casa");
        p("Ropa y calzado", "Clothing and shoes", "Roupas e calçados");
        p("Cuidado personal", "Personal care", "Cuidados pessoais");
        p("Mascotas", "Pets", "Animais de estimação");
        p("Hijos", "Children", "Filhos");
        p("Viajes", "Travel", "Viagens");
        p("Regalos", "Gifts", "Presentes");
        p("Donaciones", "Donations", "Doações");
        p("Impuestos", "Taxes", "Impostos");
        p("Comisiones bancarias", "Bank fees", "Tarifas bancárias");
        p("Pago de deudas", "Debt payments", "Pagamento de dívidas");
        p("Ahorro", "Savings", "Poupança");
        p("Negocio propio", "Own business", "Negócio próprio");
        p("Prima y bonos", "Bonuses", "Bônus e 13º");
        p("Arriendos recibidos", "Rent received", "Aluguéis recebidos");
        p("Intereses", "Interest", "Juros");
        p("Dividendos", "Dividends", "Dividendos");
        p("Rendimientos de inversiones", "Investment returns", "Rendimentos de investimentos");
        p("Pensión", "Pension", "Aposentadoria");
        p("Cesantías", "Severance fund", "FGTS");
        p("Subsidios", "Subsidies", "Subsídios");
        p("Reembolsos", "Refunds", "Reembolsos");
        p("Regalos recibidos", "Gifts received", "Presentes recebidos");
        p("Venta de bienes", "Sale of assets", "Venda de bens");
        p("Vivienda", "Housing", "Moradia");
        p("Alimentación", "Food", "Alimentação");
        p("Transporte", "Transport", "Transporte");
        p("Salud", "Health", "Saúde");
        p("Educación", "Education", "Educação");
        p("Servicios", "Utilities", "Serviços");
        p("Ocio", "Leisure", "Lazer");
        p("Otros", "Others", "Outros");
        p("Salario", "Salary", "Salário");
        p("Honorarios", "Fees", "Honorários");
        p("Ventas", "Sales", "Vendas");
        p("Otros ingresos", "Other income", "Outras receitas");
        p("Acciones", "Stocks", "Ações");
        p("Fondo", "Fund", "Fundo");
        p("Cripto", "Crypto", "Cripto");
        p("Otro", "Other", "Outro");
        // Ventana de anotar
        p("Anotar ingreso", "Add income", "Anotar receita");
        p("Anotar egreso", "Add expense", "Anotar despesa");
        p("Anotar en deudas", "Add to debts", "Anotar em dívidas");
        p("Anotar en inversiones", "Add to investments", "Anotar em investimentos");
        p("ayer", "yesterday", "ontem");
        p("anteayer", "the day before yesterday", "anteontem");
        p("Escuché:", "I heard:", "Ouvi:");
        p("Revisa antes de guardar.", "Check it before saving.", "Revise antes de salvar.");
        p("Pago a una deuda", "Payment on a debt", "Pagamento de uma dívida");
        p("Nueva deuda", "New debt", "Nova dívida");
        p("Nueva inversión", "New investment", "Novo investimento");
        p("Actualizar valor", "Update value", "Atualizar valor");
        p("Se guarda en tus datos cifrados la próxima vez que abras Qullqi.",
                "It's saved to your encrypted data the next time you open Qullqi.",
                "É salvo nos seus dados criptografados na próxima vez que você abrir o Qullqi.");
        p("Cancelar", "Cancel", "Cancelar");
        p("Guardar", "Save", "Salvar");
        p("Monto", "Amount", "Valor");
        p("Nota (opcional)", "Note (optional)", "Nota (opcional)");
        p("Nombre de la deuda, igual que en la app", "Debt name, as in the app", "Nome da dívida, igual ao do app");
        p("Valor del pago", "Payment amount", "Valor do pagamento");
        p("Nombre (ej. Crédito de libre inversión)", "Name (e.g. Personal loan)", "Nome (ex. Empréstimo pessoal)");
        p("Valor del crédito", "Loan amount", "Valor do empréstimo");
        p("Tasa de interés (%)", "Interest rate (%)", "Taxa de juros (%)");
        p("Efectiva anual", "Effective annual", "Efetiva anual");
        p("Efectiva mensual", "Effective monthly", "Efetiva mensal");
        p("Número de cuotas", "Number of installments", "Número de parcelas");
        p("Nombre (ej. Acciones Bancolombia, CDT, ETF)", "Name (e.g. stocks, CD, ETF)", "Nome (ex. ações, CDB, ETF)");
        p("Valor invertido", "Amount invested", "Valor investido");
        p("Valor actual (opcional)", "Current value (optional)", "Valor atual (opcional)");
        p("Nombre de la inversión, igual que en la app", "Investment name, as in the app", "Nome do investimento, igual ao do app");
        p("Nuevo valor actual", "New current value", "Novo valor atual");
        p("Escribe un monto mayor a cero.", "Enter an amount greater than zero.", "Digite um valor maior que zero.");
        p("Escribe el valor del pago.", "Enter the payment amount.", "Digite o valor do pagamento.");
        p("Escribe el nombre.", "Enter the name.", "Digite o nome.");
        p("Escribe el valor del crédito.", "Enter the loan amount.", "Digite o valor do empréstimo.");
        p("La tasa no puede ser negativa.", "The rate can't be negative.", "A taxa não pode ser negativa.");
        p("Escribe el número de cuotas.", "Enter the number of installments.", "Digite o número de parcelas.");
        p("Escribe el valor invertido.", "Enter the amount invested.", "Digite o valor investido.");
        p("Escribe un valor actual válido.", "Enter a valid current value.", "Digite um valor atual válido.");
        p("Escribe el nombre de la deuda.", "Enter the debt's name.", "Digite o nome da dívida.");
        p("Escribe el nombre de la inversión.", "Enter the investment's name.", "Digite o nome do investimento.");
        p("Ingreso anotado", "Income added", "Receita anotada");
        p("Egreso anotado", "Expense added", "Despesa anotada");
        p("Pago anotado", "Payment added", "Pagamento anotado");
        p("Deuda anotada", "Debt added", "Dívida anotada");
        p("Inversión anotada", "Investment added", "Investimento anotado");
        p("Valor anotado", "Value added", "Valor anotado");
        p("Ya se ve en el widget.", "It already shows in the widget.", "Já aparece no widget.");
        p("No se pudo anotar. Inténtalo de nuevo.", "Couldn't add it. Try again.", "Não foi possível anotar. Tente de novo.");
        // Voz (lo que se dice se sigue entendiendo en español)
        p("Di por ejemplo: gasté 20 mil en transporte", "Say it in Spanish, for example: gasté 20 mil en transporte",
                "Diga em espanhol, por exemplo: gasté 20 mil en transporte");
        p("Este celular no tiene reconocimiento de voz. Instala o activa la app de Google.",
                "This phone has no speech recognition. Install or turn on the Google app.",
                "Este celular não tem reconhecimento de voz. Instale ou ative o app do Google.");
        p("Para borrar por voz, abre Qullqi y usa Dictar en Registro.",
                "To delete by voice, open Qullqi and use Dictate in Record.",
                "Para apagar por voz, abra o Qullqi e use Ditar em Registro.");
    }

    /** Toma el idioma de la configuración que manda la app. */
    static void fijar(String l) {
        lg = "en".equals(l) || "pt".equals(l) ? l : "es";
    }

    static void desde(Context c) {
        fijar(WidgetDatos.config(c).optString("lang", "es"));
    }

    static String actual() {
        return lg;
    }

    private static int i() {
        return "en".equals(lg) ? 1 : "pt".equals(lg) ? 2 : 0;
    }

    static String t(String es) {
        if (es == null || i() == 0) return es;
        String[] v = T.get(es);
        return v == null ? es : v[i() - 1];
    }

    static String f(String es, int n) {
        return String.format(java.util.Locale.ROOT, t(es), n);
    }

    static String mes(int m) {
        return MESES[i()][m];
    }

    static String mesCorto(int m) {
        return MN[i()][m];
    }

    static String[] letras() {
        return LETRAS[i()];
    }

    /** Cabecera del día: "16 DE DIC", "DEC 16" o "16 DE DEZ". */
    static String dia(int d, int m) {
        String c = mesCorto(m).toUpperCase(java.util.Locale.ROOT);
        return i() == 1 ? c + " " + d : d + " DE " + c;
    }

    /** "Del 1 al 16 de dic", "Dec 1 to 16" o "De 1 a 16 de dez". */
    static String acumulado(int d, int m) {
        switch (i()) {
            case 1: return Cuentas.mayuscula(mesCorto(m)) + " 1 to " + d;
            case 2: return "De 1 a " + d + " de " + mesCorto(m);
            default: return "Del 1 al " + d + " de " + mesCorto(m);
        }
    }

    /** "16 dic" o "Dec 16". */
    static String fechaCorta(int d, int m) {
        return i() == 1 ? Cuentas.mayuscula(mesCorto(m)) + " " + d : d + " " + mesCorto(m);
    }
}
