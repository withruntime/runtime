import os

from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(f"Hello, {update.effective_user.first_name}!")


bot = Application.builder().token(os.environ["TELEGRAM_TOKEN"]).build()
bot.add_handler(CommandHandler("start", start))
bot.run_polling()
